import { useEffect, useState } from 'react'
import { Pencil, Plus, XCircle } from 'lucide-react'

import { Badge, Button, ConfirmDialog, EmptyState, ErrorState, LoadingSpinner, PageHeader, Pagination, SearchInput, Select, Table } from '../../../components/ui'
import { useAuth } from '../../../context/AuthContext'
import { useToast } from '../../../context/ToastContext'
import { getApiError } from '../../../services/errorService'
import financeService from '../../../services/financeService'
import EarningForm from '../components/EarningForm'
import { formatDate, formatMoney, statusTone } from '../utils'

const PAGE_SIZE = 15

export default function EarningsPage() {
  const [data, setData] = useState({ results: [], count: 0 })
  const [filters, setFilters] = useState({ search: '', currency: '', status: '' })
  const [page, setPage] = useState(1)
  const [version, setVersion] = useState(0)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [editor, setEditor] = useState(null)
  const [voidTarget, setVoidTarget] = useState(null)
  const [voiding, setVoiding] = useState(false)
  const { hasPermission } = useAuth()
  const { addToast } = useToast()
  const canCreate = hasPermission('finance.earnings.create')
  const canEdit = hasPermission('finance.earnings.edit')

  useEffect(() => {
    const controller = new AbortController()
    financeService.earnings.list({ ...filters, page, page_size: PAGE_SIZE }, controller.signal)
      .then((result) => {
        if (controller.signal.aborted) return
        setData(result)
        setLoading(false)
      })
      .catch((requestError) => {
        if (controller.signal.aborted) return
        if (page > 1 && requestError.response?.status === 404) {
          setPage(1)
          return
        }
        setError(getApiError(requestError).message)
        setLoading(false)
      })
    return () => controller.abort()
  }, [filters, page, version])

  const startLoading = () => {
    setLoading(true)
    setError('')
  }

  const reload = () => {
    startLoading()
    setVersion((current) => current + 1)
  }

  const changePage = (nextPage) => {
    startLoading()
    setPage(nextPage)
  }

  const setFilter = (name, value) => {
    changePage(1)
    setFilters((current) => ({ ...current, [name]: value }))
  }

  const voidEarning = async () => {
    if (voiding) return
    setVoiding(true)
    try {
      await financeService.earnings.void(voidTarget.id)
      addToast({ type: 'success', title: 'Earning voided' })
      setVoidTarget(null)
      reload()
    } catch (requestError) {
      addToast({ type: 'error', title: 'Could not void earning', message: getApiError(requestError).message })
    } finally {
      setVoiding(false)
    }
  }

  const columns = [
    { key: 'description', label: 'Description', render: (row) => <div className="primary-cell"><span>{row.description}</span>{row.source && <small>{row.source}</small>}</div> },
    { key: 'date', label: 'Date received', render: (row) => formatDate(row.date) },
    { key: 'amount', label: 'Amount', render: (row) => <strong className="table-money">{formatMoney(row.amount, row.currency)}</strong> },
    { key: 'project', label: 'Project / Product', render: (row) => <div className="primary-cell"><span>{row.project || '—'}</span>{row.product && <small>{row.product}</small>}</div> },
    { key: 'status', label: 'Status', render: (row) => <Badge tone={statusTone(row.status)}>{row.status_display}</Badge> },
    ...(canEdit ? [{
      key: 'actions',
      label: 'Actions',
      className: 'table-actions',
      render: (row) => row.status === 'RECORDED' && (
        <div className="action-group">
          <Button className="table-action-button" size="small" variant="ghost" onClick={() => setEditor(row)} title="Edit earning" aria-label={`Edit ${row.description}`}><Pencil size={16} /></Button>
          <Button className="table-action-button" size="small" variant="danger-ghost" onClick={() => setVoidTarget(row)} title="Void earning" aria-label={`Void ${row.description}`}><XCircle size={16} /></Button>
        </div>
      ),
    }] : []),
  ]

  return (
    <div className="page finance-page">
      <PageHeader
        title="Company Earnings"
        description="Record payments from customers, sales, and other business activity."
        actions={canCreate && <Button onClick={() => setEditor('create')}><Plus size={17} />Add earning</Button>}
      />
      <section className="panel">
        <div className="panel__toolbar">
          <SearchInput value={filters.search} onSearch={(value) => setFilter('search', value)} placeholder="Search earnings or customers…" />
          <span className="result-count">{data.count} {data.count === 1 ? 'entry' : 'entries'}</span>
        </div>
        <div className="finance-filters finance-filters--compact">
          <Select label="Currency" name="currency" value={filters.currency} onChange={(event) => setFilter('currency', event.target.value)}>
            <option value="">AFN &amp; USD</option><option value="AFN">AFN</option><option value="USD">USD</option>
          </Select>
          <Select label="Status" name="status" value={filters.status} onChange={(event) => setFilter('status', event.target.value)}>
            <option value="">All statuses</option><option value="RECORDED">Recorded</option><option value="VOIDED">Voided</option>
          </Select>
        </div>
        {loading ? <div className="panel__state"><LoadingSpinner label="Loading earnings" /></div>
          : error ? <ErrorState message={error} onRetry={reload} />
            : <>
              <Table columns={columns} data={data.results} empty={<EmptyState title="No earnings found" message={Object.values(filters).some(Boolean) ? 'Adjust your filters to see more entries.' : 'Recorded earnings will appear here.'} />} />
              <Pagination page={page} total={data.count} pageSize={PAGE_SIZE} onChange={changePage} />
            </>}
      </section>
      {editor && (
        <EarningForm
          earning={editor === 'create' ? undefined : editor}
          onClose={() => setEditor(null)}
          onSaved={() => {
            setEditor(null)
            reload()
          }}
        />
      )}
      <ConfirmDialog
        open={Boolean(voidTarget)}
        onClose={() => { if (!voiding) setVoidTarget(null) }}
        onConfirm={voidEarning}
        loading={voiding}
        danger
        title="Void earning?"
        message="Voiding this entry removes its amount from earnings, net revenue, and cash flow. The entry stays in the ledger."
        confirmLabel="Void earning"
      />
    </div>
  )
}
