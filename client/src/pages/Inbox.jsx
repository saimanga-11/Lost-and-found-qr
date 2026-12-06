import { useEffect, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { deleteReport, listReports, updateReport } from '../api/reports.js';

const filters = ['all', 'new', 'read', 'resolved'];

function ReportList({ status }) {
  const [reports, setReports] = useState([]);
  const [cursor, setCursor] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [busyId, setBusyId] = useState(null);
  const [confirmId, setConfirmId] = useState(null);
  const [error, setError] = useState('');
  const [copyNotice, setCopyNotice] = useState('');
  const active = useRef(false);

  useEffect(() => {
    let current = true;
    active.current = true;
    listReports({ status }).then((result) => {
      if (current) { setReports(result.reports); setCursor(result.nextCursor); }
    }).catch((requestError) => {
      if (current) setError(requestError.message);
    }).finally(() => {
      if (current) setLoading(false);
    });
    return () => { current = false; active.current = false; };
  }, [status]);

  async function loadMore() {
    if (loadingMore || busyId || !cursor) return;
    setLoadingMore(true);
    setError('');
    try {
      const result = await listReports({ status, before: cursor });
      if (active.current) { setReports((current) => [...current, ...result.reports]); setCursor(result.nextCursor); }
    } catch (requestError) {
      if (active.current) setError(requestError.message);
    } finally {
      if (active.current) setLoadingMore(false);
    }
  }

  async function changeReport(id, nextStatus) {
    if (busyId || loadingMore) return;
    setBusyId(id);
    setError('');
    try {
      const result = nextStatus ? await updateReport(id, nextStatus) : await deleteReport(id);
      window.dispatchEvent(new Event('reports:changed'));
      if (!active.current) return;
      setConfirmId(null);
      setReports((current) => current.flatMap((report) => {
        if (report.id !== id) return [report];
        return nextStatus && (!status || status === nextStatus) ? [result.report] : [];
      }));
      setCursor(null);
      const refreshed = await listReports({ status });
      if (active.current) { setReports(refreshed.reports); setCursor(refreshed.nextCursor); }
    } catch (requestError) {
      if (active.current) setError(requestError.message);
    } finally {
      if (active.current) setBusyId(null);
    }
  }

  async function copyContact(contact) {
    try {
      await navigator.clipboard.writeText(contact);
      if (active.current) setCopyNotice('Contact copied.');
    } catch {
      if (active.current) setCopyNotice('Could not copy contact. You can select and copy it manually.');
    }
  }

  return (
    <>
      {loading && <p className="form-intro" aria-live="polite">Loading reports...</p>}
      {error && <p className="form-error inbox-error" role="alert">{error}</p>}
      {copyNotice && <p className="field-hint inbox-notice" role="status">{copyNotice}</p>}
      {!loading && !error && reports.length === 0 && <p className="empty-state">{status ? `No ${status} reports yet.` : 'No reports yet. Messages from finders will appear here.'}</p>}
      {!loading && reports.length > 0 && <div className="report-list">
        {reports.map((report) => {
          const location = report.location;
          const hasLocation = location && typeof location.lat === 'number' && Number.isFinite(location.lat) && typeof location.lng === 'number' && Number.isFinite(location.lng);
          return <article className="report-card" key={report.id}>
            <div className="report-heading"><div><h2>{report.item.name}</h2><p className="report-meta">{report.item.type} · {new Date(report.createdAt).toLocaleString()}</p></div><span className={`status-badge report-status-${report.status}`}>{report.status}</span></div>
            <p className="report-message">{report.message}</p>
            {report.finderContact && <div className="report-contact"><div><strong>Contact</strong><p className="report-text">{report.finderContact}</p></div><button className="quiet-button" type="button" disabled={Boolean(busyId) || loadingMore} onClick={() => copyContact(report.finderContact)}>Copy</button></div>}
            {hasLocation && <p><a className="report-link" href={`https://www.google.com/maps?q=${location.lat},${location.lng}`} target="_blank" rel="noopener noreferrer">View approximate location</a></p>}
            <div className="card-actions report-actions">
              <button className="quiet-button" type="button" disabled={Boolean(busyId) || loadingMore || report.status === 'read'} onClick={() => changeReport(report.id, 'read')}>Mark read</button>
              <button className="quiet-button" type="button" disabled={Boolean(busyId) || loadingMore || report.status === 'resolved'} onClick={() => changeReport(report.id, 'resolved')}>Mark resolved</button>
              <button className="quiet-button" type="button" disabled={Boolean(busyId) || loadingMore || report.status === 'new'} onClick={() => changeReport(report.id, 'new')}>Mark as new</button>
              <button className="quiet-button delete-button" type="button" disabled={Boolean(busyId) || loadingMore} onClick={() => setConfirmId(report.id)}>Delete</button>
            </div>
            {busyId === report.id && <p className="field-hint inbox-notice" aria-live="polite">Saving...</p>}
            {confirmId === report.id && <div className="delete-confirm"><p>Delete this report?</p><div className="card-actions"><button className="quiet-button delete-button" type="button" disabled={Boolean(busyId) || loadingMore} onClick={() => changeReport(report.id, null)}>Yes, delete</button><button className="quiet-button" type="button" disabled={Boolean(busyId) || loadingMore} onClick={() => setConfirmId(null)}>Cancel</button></div></div>}
          </article>;
        })}
      </div>}
      {!loading && cursor && <button className="quiet-button load-more" type="button" disabled={Boolean(busyId) || loadingMore} onClick={loadMore}>{loadingMore ? 'Loading...' : 'Load more'}</button>}
    </>
  );
}

export default function Inbox() {
  const [searchParams] = useSearchParams();
  const selected = filters.includes(searchParams.get('status')) ? searchParams.get('status') : 'all';
  return (
    <main className="dashboard-content inbox-page">
      <p className="eyebrow">OWNER DASHBOARD</p>
      <h1>Inbox</h1>
      <p className="form-intro">Messages from people who found your items.</p>
      <nav className="inbox-filters" aria-label="Filter reports">
        {filters.map((filter) => <Link key={filter} to={filter === 'all' ? '/inbox' : `/inbox?status=${filter}`} className={selected === filter ? 'filter-active' : ''} aria-current={selected === filter ? 'page' : undefined}>{filter}</Link>)}
      </nav>
      <ReportList key={selected} status={selected === 'all' ? undefined : selected} />
    </main>
  );
}
