import { useLayoutEffect, useRef, useState } from 'react'
import { ArrowRight, ArrowUpRight } from 'lucide-react'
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
  if (tel && (!/^\+?[\d\s().-]+$/.test(tel) || !/^\d{7,15}$/.test(tel.replace(/\D/g, '')))) {
    errors.phone = 'Enter a phone number with 7 to 15 digits.'
  }
  if (!category.value) errors.category = 'Choose an inquiry category.'
  if (!message.value.trim()) errors.message = 'Tell us about your requirements.'
  return errors
}

function draftLink(form) {
  const { name, organization, email, phone, category, message } = form.elements
  const body = [
    'Name: ' + name.value.trim(),
    organization.value.trim() && 'Organization: ' + organization.value.trim(),
    email.value && 'Email: ' + email.value,
    phone.value.trim() && 'Phone / WhatsApp: ' + phone.value.trim()
  ].filter(Boolean).join('\r\n') + '\r\n\r\n' + message.value.trim().replace(/\r?\n/g, '\r\n')
  return 'mailto:' + inbox + '?subject=' + encodeURIComponent('Inquiry about ' + category.value)
    + '&body=' + encodeURIComponent(body)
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
  const [draft, setDraft] = useState(false)
  const lastOpen = useRef(-Infinity)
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

  function compose(event) {
    event.preventDefault()
    const form = event.currentTarget
    const problems = checkInquiry(form)
    setErrors(problems)
    const first = Object.keys(problems)[0]
    if (first) {
      requestAnimationFrame(() => form.querySelector('#contact-' + first).focus())
      return
    }
    // A mail handler can open outside the browser. Never infer delivery from it.
    if (performance.now() - lastOpen.current < 1500) return
    lastOpen.current = performance.now()
    setDraft(true)
    window.location.href = draftLink(form)
  }

  function edit(form) {
    setDraft(false)
    if (Object.keys(errors).length) setErrors(checkInquiry(form))
  }

  return <form className="inquiry" ref={inquiry} noValidate onSubmit={compose} onChange={event => edit(event.currentTarget)} aria-label="Project inquiry">
    <Field label="Your name" name="name" autoComplete="name" required error={errors.name} />
    <Field label="Organization" name="organization" autoComplete="organization" />
    <Field label="Email" name="email" type="email" autoComplete="email" error={errors.email} />
    <Field label="Phone / WhatsApp" name="phone" type="tel" autoComplete="tel" error={errors.phone} />
    <Field label="I'm interested in" name="category" as={CategoryPicker} required
      options={categories} onEdit={edit} error={errors.category} />
    <Field label="Project requirements" name="message" as="textarea" rows={4} required error={errors.message} />
    <div className="inquiry-actions">
      <button className="button primary" type="submit" aria-describedby="inquiry-note">
        Send inquiry <ArrowRight />
      </button>
      <p id="inquiry-note" role="status">{draft
        ? 'Send the draft in your email app. If it didn’t open, email ' + inbox + '.'
        : 'Opens your email app to review and send.'}</p>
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
