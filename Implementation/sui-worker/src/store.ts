import { randomUUID } from 'node:crypto';
import type { Pool, ResultSetHeader } from 'mysql2/promise';
import type { Job } from './evidence.js';

/** Only the first unconfirmed sequence of a released pass can be leased. */
export class Store {
  constructor(private readonly pool: Pool) {}
  async claim(): Promise<Job | undefined> {
    const db = await this.pool.getConnection();
    try {
      await db.query('SET TRANSACTION ISOLATION LEVEL READ COMMITTED');
      await db.beginTransaction();
      const [rows] = await db.query<Job[]>(`SELECT p.*,t.pass_key,t.token_id,t.chain_id,t.package_id,t.index_id
        FROM pass_tokens t JOIN pass_activities p ON p.card_id=t.card_id AND p.sequence_no=t.confirmed_count
        WHERE t.released AND p.status IN ('PENDING','RETRY','SUBMITTING','UNKNOWN')
          AND (p.lease_until IS NULL OR p.lease_until<UTC_TIMESTAMP(6)) AND (p.status='PENDING' OR p.next_attempt<=UTC_TIMESTAMP(6))
        ORDER BY p.next_attempt,p.event_id LIMIT 1 FOR UPDATE SKIP LOCKED`);
      const job = rows[0];
      if (job) {
        job.lease_token = randomUUID();
        await db.execute(`UPDATE pass_activities SET lease_token=?,lease_until=TIMESTAMPADD(SECOND,90,UTC_TIMESTAMP(6)),
          attempts=attempts+1 WHERE event_id=?`, [job.lease_token,job.event_id]);
      }
      await db.commit();
      return job;
    } catch (error) { await db.rollback(); throw error; }
    finally { db.release(); }
  }

  /** Persist the signed digest before transmission so a restart can reconcile the exact request. */
  async update(job: Job, fields: string, values: (string | number | null)[]) {
    const [result] = await this.pool.execute<ResultSetHeader>(`UPDATE pass_activities SET ${fields}
      WHERE event_id=? AND lease_token=? AND lease_until>UTC_TIMESTAMP(6)`, [...values,job.event_id,job.lease_token]);
    if (result.affectedRows !== 1) throw new Error('LEASE_LOST');
  }

  async confirm(job: Job, token: string, digest: string) {
    const db = await this.pool.getConnection();
    try {
      await db.beginTransaction();
      const [activity] = await db.execute<ResultSetHeader>(`UPDATE pass_activities SET status='CONFIRMED',
        digest=?,confirmed_at=UTC_TIMESTAMP(6),lease_token=NULL,lease_until=NULL
        WHERE event_id=? AND lease_token=? AND lease_until>UTC_TIMESTAMP(6)`, [digest,job.event_id,job.lease_token]);
      const [pass] = await db.execute<ResultSetHeader>(`UPDATE pass_tokens SET token_id=?,confirmed_count=confirmed_count+1
        WHERE card_id=? AND confirmed_count=? AND (token_id IS NULL OR token_id=?)`, [token,job.card_id,job.sequence_no,token]);
      if (activity.affectedRows !== 1 || pass.affectedRows !== 1) throw new Error('LEASE_LOST');
      await db.commit();
    } catch (error) { await db.rollback(); throw error; }
    finally { db.release(); }
  }
}
