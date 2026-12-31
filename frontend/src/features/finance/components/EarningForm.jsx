import { useId, useState } from 'react'

import { Button, Input, Modal, Select } from '../../../components/ui'
import { useToast } from '../../../context/ToastContext'
import { fieldError, getApiError } from '../../../services/errorService'
import financeService from '../../../services/financeService'
import { today } from '../utils'

export default function EarningForm({ earning, onClose, onSaved }) {
  const formId = useId()
  const [form, setForm] = useState(() => ({
    description: earning?.description ?? '',
    date: earning?.date ?? today(),
    amount: earning?.amount ?? '',
    currency: earning?.currency ?? 'AFN',
    source: earning?.source ?? '',
    project: earning?.project ?? '',
    product: earning?.product ?? '',
    notes: earning?.notes ?? '',
  }))
  const [error, setError] = useState(null)
  const [dirty, setDirty] = useState(false)
  const [saving, setSaving] = useState(false)
  const { addToast } = useToast()

  const close = () => {
    if (saving) return
    if (dirty && !window.confirm('Discard your unsaved changes?')) return
    onClose()
  }

  const field = (name) => ({
    id: `${formId}-${name}`,
    name,
    value: form[name],
    error: fieldError(error?.fields, name),
    onChange: (event) => {
      setForm((current) => ({ ...current, [name]: event.target.value }))
      setDirty(true)
    },
  })

  const submit = async (event) => {
    event.preventDefault()
    if (saving) return
    setSaving(true)
    setError(null)
    try {
      if (earning) await financeService.earnings.update(earning.id, form)
      else await financeService.earnings.create(form)
      addToast({ type: 'success', title: earning ? 'Earning updated' : 'Earning recorded' })
      onSaved()
    } catch (requestError) {
      setError(getApiError(requestError, 'The earning could not be saved.'))
    } finally {
      setSaving(false)
    }
  }

  return (
    <Modal
      open
      onClose={close}
      size="large"
      title={earning ? 'Edit earning' : 'Add company earnings'}
      footer={
        <>
          <Button variant="secondary" onClick={close} disabled={saving}>Cancel</Button>
          <Button type="submit" form={formId} loading={saving}>{earning ? 'Save changes' : 'Record earning'}</Button>
        </>
      }
    >
      {error && <div className="form-alert" role="alert">{error.message}</div>}
      <form id={formId} className="form-grid" onSubmit={submit}>
        <Input {...field('description')} className="field--full" label="Description" maxLength={300} placeholder="e.g. Website development payment" required />
        <Input {...field('amount')} label="Amount" type="number" min="0.01" step="0.01" inputMode="decimal" required />
        <Select {...field('currency')} label="Currency" required>
          <option value="AFN">AFN — Afghan afghani</option>
          <option value="USD">USD — US dollar</option>
        </Select>
        <Input {...field('date')} label="Date received" type="date" required />
        <Input {...field('source')} label="Customer or source" maxLength={160} />
        <Input {...field('project')} label="Project" maxLength={160} />
        <Input {...field('product')} label="Product" maxLength={160} />
        <div className="field field--full">
          <label htmlFor={`${formId}-notes`}>Notes</label>
          <textarea id={`${formId}-notes`} name="notes" className="input" rows={3} value={form.notes} onChange={field('notes').onChange} />
        </div>
      </form>
    </Modal>
  )
}
