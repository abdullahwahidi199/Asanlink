import { useLayoutEffect, useRef, useState } from 'react'
import axios from 'axios'
import { ArrowRight, ArrowUpRight } from 'lucide-react'
import { fieldError, getApiError } from '../../services/errorService'
import ContactIllustration from './contact-illustration.jsx'
import { CategoryPicker } from './category-picker.jsx'
import { onEntrance } from './visibility.js'
import { inbox, phone, whatsapp } from './contactInfo.js'

const methods = [
  ['phone', 'Phone', phone, 'tel:' + phone.replaceAll(' ', '')],
  ['whatsapp', 'WhatsApp', 'Start a conversation', whatsapp],
  ['email', 'Email', inbox, 'mailto:' + inbox]
]
const categories = [
  'AsanSchool', 'Restaurant management software', 'Course management software',
  'Custom software development', 'Web & mobile applications', 'Other inquiries'
]

function checkInquiry(form) {
  const { name, email, phone, category, message } = form.elements
  const errors = {}
  if (!name.value.trim()) errors.name = 'Enter your name.'
  if (!email.value && !phone.value.trim()) errors.email = 'Enter an email address or phone number.'
  else if (!email.validity.valid) errors.email = 'Enter a valid email address.'
  const tel = phone.value.trim()
  if (tel && (!/^\+?[\d ().-]+$/.test(tel) || !/^\d{7,15}$/.test(tel.replace(/\D/g, '')))) {
    errors.phone = 'Enter a phone number with 7 to 15 digits.'
  }
  if (!category.value) errors.category = 'Choose an inquiry category.'
  if (!message.value.trim()) errors.message = 'Tell us about your requirements.'
  return errors
}

function Field({ label, error, as: Control = 'input', name, children, ...props }) {
  const id = 'contact-' + name
  return <div className="inquiry-field">
    <label id={id + '-label'} htmlFor={id}>{label}</label>
    <Control {...props} id={id} name={name} aria-invalid={error ? true : undefined}
      aria-describedby={error ? id + '-error' : undefined}>{children}</Control>
    {error && <span className="inquiry-error" id={id + '-error'}>{error}</span>}
  </div>
}

function InquiryForm() {
  const [errors, setErrors] = useState({})
  const [sending, setSending] = useState(false)
  const [notice, setNotice] = useState(null)
  const [pickerKey, setPickerKey] = useState(0)
  const inquiry = useRef(null)

  useLayoutEffect(() => {
    const form = inquiry.current
    const events = new AbortController()
    const stacked = matchMedia('(max-width: 1024px)')
    const art = form.closest('section').querySelector('.contact-art')
    let stop
    function finish() {
      events.abort()
      stop?.()
      delete form.dataset.curtain
    }
    form.addEventListener('focusin', finish, { signal: events.signal })
    form.addEventListener('pointerdown', finish, { signal: events.signal })
    form.dataset.curtain = 'waiting'
    function begin(animate) {
      stacked.removeEventListener('change', observe)
      if (!animate) return finish()
      form.dataset.curtain = 'playing'
      const last = form.querySelector('textarea').getAnimations().find(a => a.animationName === 'unfold-field')
      if (last) last.finished.then(finish, finish)
      else finish()
    }
    function observe() {
      stop?.()
      stop = onEntrance(stacked.matches ? form : art, begin)
    }
    stacked.addEventListener('change', observe, { signal: events.signal })
    observe()
    return finish
  }, [])

  async function submit(event) {
    event.preventDefault()
    if (sending) return
    const form = event.currentTarget
    const problems = checkInquiry(form)
    setNotice(null)
    setErrors(problems)
    const first = Object.keys(problems)[0]
    if (first) {
      requestAnimationFrame(() => form.querySelector('#contact-' + first)?.focus())
      return
    }

    const payload = Object.fromEntries(new FormData(form))
    setSending(true)
    try {
      // Public requests must not send workspace credentials or redirect to login.
      const response = await axios.post('public/v1/inquiries/', payload, {
        baseURL: import.meta.env.VITE_API_URL || '/api',
        timeout: 15000,
      })
      if (response.status !== 201 || response.data?.received !== true) {
        setNotice({ error: true, text: 'We could not confirm delivery. Please try again or contact us directly.' })
        return
      }
      form.reset()
      setPickerKey(key => key + 1)
      setNotice({ text: 'Thank you! We received your inquiry.' })
    } catch (error) {
      const { fields, message, status } = getApiError(error, 'We could not send your inquiry. Please try again.')
      const problems = {}
      for (const name of Object.keys(payload)) {
        const detail = fieldError(fields, name)
        if (detail) problems[name] = detail
      }
      setErrors(problems)
      const first = Object.keys(problems)[0]
      if (first) requestAnimationFrame(() => form.querySelector('#contact-' + first)?.focus())
      const text = status === 429 ? 'Too many attempts. Please wait a minute and try again.'
        : first ? 'Please check the highlighted fields.' : message
      setNotice({ error: true, text })
    } finally {
      setSending(false)
    }
  }

  function edit(form) {
    setNotice(null)
    if (Object.keys(errors).length) setErrors(checkInquiry(form))
  }

  return <form className="inquiry" ref={inquiry} noValidate onSubmit={submit}
    onChange={event => edit(event.currentTarget)} aria-label="Project inquiry" aria-busy={sending}>
    <Field label="Your name" name="name" autoComplete="name" required maxLength={160}
      disabled={sending} error={errors.name} />
    <Field label="Organization" name="organization" autoComplete="organization" maxLength={200}
      disabled={sending} error={errors.organization} />
    <Field label="Email" name="email" type="email" autoComplete="email" maxLength={254}
      disabled={sending} error={errors.email} />
    <Field label="Phone / WhatsApp" name="phone" type="tel" autoComplete="tel" maxLength={32}
      disabled={sending} error={errors.phone} />
    <Field key={pickerKey} label="I'm interested in" name="category" as={CategoryPicker} required
      options={categories} onEdit={edit} disabled={sending} error={errors.category} />
    <Field label="Project requirements" name="message" as="textarea" rows={4} required maxLength={5000}
      disabled={sending} error={errors.message} />
    <div className="inquiry-actions">
      <button className="button primary" type="submit" aria-describedby="inquiry-note" disabled={sending}>
        {sending ? 'Sending…' : 'Send inquiry'} <ArrowRight />
      </button>
      <p id="inquiry-note" role="status" data-error={notice?.error}>
        {notice?.text || 'Include an email address or phone number so we can reply.'}
      </p>
    </div>
    <span className="entrance-cue" aria-hidden="true" />
  </form>
}

export default function Contact() {
  return <section id="contact" className="contact" aria-labelledby="contact-title">
    <div className="container">
      <div className="contact-info">
        <div data-reveal="rise">
          <h2 id="contact-title">Let’s discuss <span>your project.</span></h2>
          <p>Tell us about your organization and software requirements. We’ll help you find the right solution.</p>
        </div>
        <ContactIllustration />
      </div>
      <InquiryForm />
      <div className="contact-methods" data-reveal="methods">
        {methods.map(([icon, label, text, href]) => <a href={href} key={icon}>
          <img src={'/landing/icons/contact/' + icon + '.webp'} width="46" height="46" alt="" loading="lazy" />
          <span><small>{label}</small>{text}</span>
          <ArrowUpRight />
        </a>)}
      </div>
    </div>
  </section>
}
