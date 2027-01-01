import { useEffect, useState } from 'react'

import { Button, EmptyState, ErrorState, LoadingSpinner, Modal, Pagination, SearchInput, Table } from '../../components/ui'
import { getApiError } from '../../services/errorService'
import websiteService from '../../services/websiteService'

const pageSize = 10
const received = (item) => new Date(item.created_at).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' })

function InquiryDetails({ item, onClose }) {
  return (
    <Modal open onClose={onClose} title="Inquiry details" description={received(item)}>
      <dl className="inquiry-details">
        <div><dt>From</dt><dd>{item.name}</dd></div>
        {item.organization && <div><dt>Organization</dt><dd>{item.organization}</dd></div>}
        {item.email && <div><dt>Email</dt><dd><a href={'mailto:' + encodeURIComponent(item.email).replace('%40', '@')}>{item.email}</a></dd></div>}
        {item.phone && <div><dt>Phone</dt><dd><a href={'tel:' + item.phone.replace(/[^+0-9]/g, '')}>{item.phone}</a></dd></div>}
        <div><dt>Interest</dt><dd>{item.category}</dd></div>
        <div><dt>Project requirements</dt><dd dir="auto">{item.message}</dd></div>
      </dl>
    </Modal>
  )
}

export default function InquiriesPage() {
  const [query, setQuery] = useState({ page: 1, search: '' })
  const [result, setResult] = useState(null)
  const [selected, setSelected] = useState(null)

  useEffect(() => {
    const controller = new AbortController()
    const { signal } = controller
    websiteService.listInquiries({ ...query, page_size: pageSize }, signal)
      .then((data) => {
        if (signal.aborted) return
        setResult(Array.isArray(data?.results) ? data : { error: 'The server returned an unexpected response.' })
      })
      .catch((error) => {
        if (!signal.aborted) setResult({ error: getApiError(error).message })
      })
    return () => controller.abort()
  }, [query])

  function load(page, search = query.search) {
    setResult(null)
    setQuery({ page, search })
  }

  const columns = [
    {
      key: 'name', label: 'From',
      render: (item) => (
        <div className="primary-cell">
          <strong>{item.name}</strong>
          {item.organization && <span>{item.organization}</span>}
        </div>
      ),
    },
    { key: 'category', label: 'Interest' },
    {
      key: 'contact', label: 'Contact',
      render: (item) => (
        <div className="primary-cell">
          {item.email && <small>{item.email}</small>}
          {item.phone && <small>{item.phone}</small>}
        </div>
      ),
    },
    { key: 'created_at', label: 'Received', render: received },
    {
      key: 'actions', label: 'Message', className: 'table-actions',
      render: (item) => <Button size="small" variant="secondary" onClick={() => setSelected(item)}>View inquiry</Button>,
    },
  ]

  return (
    <section className="panel website-resource website-inquiries">
      <div className="panel__header website-resource__header">
        <div>
          <h2>Inquiries</h2>
          <p>Messages from the website contact form, newest first.</p>
        </div>
        <Button variant="secondary" onClick={() => load(1)} disabled={!result}>Refresh</Button>
      </div>
      <div className="panel__toolbar">
        <SearchInput value={query.search} onSearch={(search) => load(1, search)} placeholder="Search inquiries" />
        {result?.count != null && <span className="result-count">{result.count} {result.count === 1 ? 'inquiry' : 'inquiries'}</span>}
      </div>
      {!result ? (
        <div className="panel__state"><LoadingSpinner label="Loading inquiries" /></div>
      ) : result.error ? (
        <ErrorState title="Unable to load inquiries" message={result.error} onRetry={() => load(query.page)} />
      ) : (
        <>
          <Table
            columns={columns}
            data={result.results}
            empty={query.search
              ? <EmptyState title="No matching inquiries" action={<Button variant="secondary" onClick={() => load(1, '')}>Clear search</Button>} />
              : <EmptyState title="No inquiries yet" message="New messages will appear here when visitors submit the contact form." />}
          />
          <Pagination page={query.page} total={result.count} pageSize={pageSize} onChange={load} />
        </>
      )}
      {selected && <InquiryDetails item={selected} onClose={() => setSelected(null)} />}
    </section>
  )
}
