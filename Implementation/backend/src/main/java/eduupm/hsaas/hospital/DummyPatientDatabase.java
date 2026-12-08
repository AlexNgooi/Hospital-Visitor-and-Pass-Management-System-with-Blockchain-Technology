package eduupm.hsaas.hospital;

import com.zaxxer.hikari.HikariConfig;
import com.zaxxer.hikari.HikariDataSource;
import java.sql.SQLException;
import java.sql.SQLTimeoutException;
import org.springframework.core.env.Environment;

/** Owns a separate read-only pool; hospital records never enter the application's transaction manager. */
public final class DummyPatientDatabase implements HospitalVerificationPort, AutoCloseable {
    private final HikariDataSource pool;

    private DummyPatientDatabase(HikariDataSource pool) { this.pool = pool; }

    /** Only a dedicated loopback synthetic database and its view-only account can be configured. */
    public static DummyPatientDatabase open(Environment environment) {
        String port = environment.getProperty("hsaas.patient-database.port", "3306");
        String user = environment.getProperty("hsaas.patient-database.user", "");
        String password = environment.getProperty("hsaas.patient-database.password", "");
        if (!port.matches("[0-9]{1,5}") || Integer.parseInt(port) < 1 || Integer.parseInt(port) > 65535
                || !user.equals("hsaas_patient_reader") || password.isBlank() || password.startsWith("REPLACE_"))
            throw new IllegalStateException("Prepare the dedicated dummy patient database configuration");
        var config = new HikariConfig();
        config.setPoolName("dummy-patient-lookup");
        config.setJdbcUrl("jdbc:mysql://127.0.0.1:" + port + "/hsaas_patient_dummy");
        config.setUsername(user); config.setPassword(password);
        config.setReadOnly(true); config.setMaximumPoolSize(2); config.setMinimumIdle(0);
        config.setConnectionTimeout(3000); config.setValidationTimeout(1000);
        config.setInitializationFailTimeout(3000);
        config.addDataSourceProperty("connectTimeout", "3000");
        config.addDataSourceProperty("socketTimeout", "3000");
        config.addDataSourceProperty("allowMultiQueries", "false");
        config.addDataSourceProperty("allowLoadLocalInfile", "false");
        HikariDataSource pool = null;
        try {
            pool = new HikariDataSource(config);
            // Reject an accidentally privileged reader rather than relying only on application query discipline.
            try (var connection = pool.getConnection(); var statement = connection.createStatement()) {
                statement.setQueryTimeout(3);
                try (var grants = statement.executeQuery("SHOW GRANTS FOR CURRENT_USER()")) {
                    boolean viewSelect = false;
                    while (grants.next()) {
                        String grant = grants.getString(1);
                        if (grant.startsWith("GRANT SELECT ON `hsaas_patient_dummy`.`penjaga_patient_lookup` TO ")
                                && !grant.contains(" WITH GRANT OPTION")) viewSelect = true;
                        else if (!grant.startsWith("GRANT USAGE ON *.* TO ") || grant.contains(" WITH GRANT OPTION"))
                            throw new IllegalStateException("Patient reader must have view-only privileges");
                    }
                    if (!viewSelect) throw new IllegalStateException("Patient view SELECT is required");
                }
            }
            // Verify the view contract without selecting patient rows or touching application data.
            try (var connection = pool.getConnection(); var statement = connection.prepareStatement(
                    "SELECT mrn,patient_name,ward_code,ward_name,floor,bed_number FROM penjaga_patient_lookup WHERE 1=0")) {
                statement.setQueryTimeout(3);
                try (var ignored = statement.executeQuery()) { /* Metadata readiness only. */ }
            }
            return new DummyPatientDatabase(pool);
        } catch (Exception unavailable) {
            if (pool != null) pool.close();
            // Driver exception messages can contain account or connection details; do not propagate them.
            throw new IllegalStateException("Dummy patient database/view is not ready");
        }
    }

    @Override public String version() { return "patient-database-v1"; }
    @Override public String patientSource() { return "PATIENT_DATABASE_SYNTHETIC"; }

    /** The legacy port still requires a ward match; it never promotes a lookup to staff approval. */
    @Override public Outcome verify(String mrn, String ward) {
        var result = lookup(mrn);
        return result.outcome() == Outcome.MATCH && !result.patient().wardCode().equals(ward)
                ? Outcome.NO_MATCH : result.outcome();
    }

    /** An indexed exact parameter lookup selects only the public view, without fixtures or cached fallback. */
    @Override public Lookup lookup(String mrn) {
        if (mrn == null || !mrn.matches("[A-Za-z0-9][A-Za-z0-9-]{0,24}")) return new Lookup(Outcome.NO_MATCH, null);
        try (var connection = pool.getConnection(); var statement = connection.prepareStatement(
                "SELECT patient_name,ward_code,bed_number FROM penjaga_patient_lookup WHERE mrn=? LIMIT 2")) {
            statement.setString(1, mrn); statement.setQueryTimeout(3);
            try (var rows = statement.executeQuery()) {
                if (!rows.next()) return new Lookup(Outcome.NO_MATCH, null);
                String name = rows.getString("patient_name"), ward = rows.getString("ward_code"), bed = rows.getString("bed_number");
                // Invalid/ambiguous hospital data is unavailable, never a partial or invented patient match.
                if (rows.next() || !printable(name, 100) || ward == null || !ward.matches("[A-Za-z0-9_-]{1,32}")
                        || bed != null && !printable(bed, 64)) return new Lookup(Outcome.UNAVAILABLE, null);
                return new Lookup(Outcome.MATCH, new Patient(name, ward, bed));
            }
        } catch (SQLException failure) {
            boolean timeout = failure instanceof SQLTimeoutException || "S1T00".equals(failure.getSQLState())
                    || "HYT00".equals(failure.getSQLState());
            return new Lookup(timeout ? Outcome.TIMEOUT : Outcome.UNAVAILABLE, null);
        }
    }

    /** Reject malformed text before the domain service normalizes its minimal snapshot. */
    private static boolean printable(String value, int max) {
        return value != null && value.codePoints().anyMatch(point -> !Character.isWhitespace(point) && !Character.isSpaceChar(point))
                && value.codePointCount(0, value.length()) <= max
                && value.codePoints().noneMatch(point -> Character.isISOControl(point)
                    || Character.getType(point) == Character.FORMAT || Character.getType(point) == Character.SURROGATE);
    }

    @Override public void close() { pool.close(); }
}
