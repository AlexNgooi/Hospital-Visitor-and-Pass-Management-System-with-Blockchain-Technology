import { randomUUID } from 'node:crypto';
import type { Pool, ResultSetHeader } from 'mysql2/promise';
import type { Job } from './evidence.js';

export class LeaseLost extends Error {}
/** A short transaction claims one row. Every later write fences by token and database lease time. */
export class Store {
  constructor(private readonly pool: Pool) {}
  async claim(onlyEvent?: string): Promise<Job | undefined> {
    const connection = await this.pool.getConnection();
    try {
      await connection.query('SET TRANSACTION ISOLATION LEVEL READ COMMITTED');
      await connection.beginTransaction();
      const [rows] = await connection.query<Job[]>(`SELECT o.* FROM blockchain_outbox o
        WHERE (lease_until IS NULL OR lease_until < UTC_TIMESTAMP(6)) AND next_attempt_at <= UTC_TIMESTAMP(6)
        AND (status IN ('PENDING','RETRY','SUBMITTING','UNKNOWN') OR verify_requested=TRUE)
        ${onlyEvent ? 'AND event_id=?' : ''} ORDER BY next_attempt_at,event_id LIMIT 1 FOR UPDATE SKIP LOCKED`, onlyEvent ? [onlyEvent] : []);
      const row = rows[0];
      if (!row) { await connection.commit(); return undefined; }
      const token = randomUUID();
      await connection.execute('UPDATE blockchain_outbox SET lease_token=?,lease_until=TIMESTAMPADD(SECOND,45,UTC_TIMESTAMP(6)),attempts=attempts+1 WHERE event_id=?', [token, row.event_id]);
      await connection.commit();
      // Safe audit fields are the sole source read outside the queue; no user/registration PII tables are accessible.
      const [evidence] = await connection.query<Job[]>(`SELECT o.*,e.*
        FROM blockchain_outbox o JOIN blockchain_worker_evidence e ON e.event_id=o.event_id WHERE o.event_id=? AND o.lease_token=?`, [row.event_id, token]);
      return evidence[0];
    } catch (error) { await connection.rollback(); throw error; }
    finally { connection.release(); }
  }
  /** SQL fragments are internal constants; queue contents never supply identifiers or mutation expressions. */
  async update(job: Job, expression: string, values: (string | number | null)[] = []): Promise<void> {
    const [result] = await this.pool.execute<ResultSetHeader>(`UPDATE blockchain_outbox SET ${expression}
      WHERE event_id=? AND lease_token=? AND lease_until>UTC_TIMESTAMP(6)`, [...values, job.event_id, job.lease_token]);
    if (result.affectedRows !== 1) throw new LeaseLost();
  }
  async release(job: Job): Promise<void> {
    await this.update(job, 'lease_token=NULL,lease_until=NULL');
  }
}
