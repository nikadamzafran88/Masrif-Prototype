import {useState} from 'react'
import {Button, Icon} from '../../components/ui'
import {Dropdown} from '../../components/Dropdown'
import {DemoDocument, FlowDetails} from '../../components/FeatureFlow'
import {Page} from '../market/parts'
import {Steps} from '../../features/apply/Applications'
import {money, parseAmount} from '../../lib/demo'
import {decide, fmt, matchProgramme} from './service'
import {documentsFor, institutions, levels} from './data'

/* Scholarship application: details, family, documents, declaration, review. A draft is kept so the student can come back later. */

const labels = ['Your studies', 'Your family', 'Documents', 'Declaration', 'Review']

export function Apply({programme, store, save, today, back, onSubmitted}) {
  const profile = store.profile
  const [form, setForm] = useState(
    () =>
      store.drafts[programme.id] || {
        level: profile?.level || '',
        institution: '',
        course: '',
        cgpa: profile?.cgpa || '',
        income: profile ? (profile.income / 100).toFixed(2) : '',
        dependants: '',
        documents: {},
        declared: false,
        consent: false
      }
  )
  const [step, setStep] = useState(0)
  const [uploading, setUploading] = useState('')
  const [error, setError] = useState('')
  const needed = documentsFor(programme)
  const edit = (field, value) => {
    setForm(previous => ({...previous, [field]: value}))
    setError('')
  }
  const profileNow = () => ({
    level: form.level,
    cgpa: form.cgpa,
    income: parseAmount(form.income.trim()),
    citizen: profile ? profile.citizen : true
  })

  function validate() {
    if (step === 0) {
      if (!form.level) return 'Choose your level of study.'
      if (!form.institution) return 'Choose your school or institution.'
      if (form.course.trim().length < 3) return 'Enter your course or class.'
      if (!/^[0-4](\.\d{1,2})?$/.test(form.cgpa) || Number(form.cgpa) > 4)
        return 'Enter your result as a number from 0 to 4, for example 3.45.'
    }
    if (step === 1) {
      if (!/^\d{1,8}(\.\d{1,2})?$/.test(form.income.trim()))
        return 'Enter your household monthly income in ringgit, for example 3500.'
      if (!/^\d{1,2}$/.test(form.dependants)) return 'Enter how many people depend on the household income (0 to 99).'
    }
    if (step === 2) {
      const missing = needed.find(name => !form.documents[name])
      if (missing) return 'Attach your ' + missing.toLowerCase() + '.'
    }
    if (step === 3 && !(form.declared && form.consent)) return 'Tick both boxes to continue.'
    return ''
  }
  function next() {
    const problem = validate()
    if (problem) {
      setError(problem)
      return
    }
    setError('')
    setStep(step + 1)
  }
  const saveDraft = () => {
    save({...store, drafts: {...store.drafts, [programme.id]: form}})
    back()
  }

  function submit() {
    const fit = matchProgramme(programme, profileNow(), today)
    if (!fit.ok) {
      setError(fit.reasons[0])
      return
    }
    const entry = {
      id: 'a' + crypto.randomUUID().slice(0, 6),
      ref: 'EDU-' + crypto.randomUUID().slice(0, 6).toUpperCase(),
      programmeId: programme.id,
      placedAt: new Date().getTime(),
      date: today,
      level: form.level,
      institution: form.institution,
      course: form.course.trim(),
      cgpa: Number(form.cgpa),
      income: parseAmount(form.income.trim()),
      documents: form.documents,
      ...decide(programme, form),
      status: 'Active',
      schedule: []
    }
    const drafts = {...store.drafts}
    delete drafts[programme.id]
    save({
      ...store,
      applications: [entry, ...store.applications],
      drafts,
      profile: store.profile || {level: form.level, cgpa: form.cgpa, income: entry.income, citizen: true}
    })
    onSubmitted(entry)
  }

  if (uploading)
    return (
      <Page slug="education-fund" className="ef" title="Attach document" back={() => setUploading('')}>
        <DemoDocument
          label={uploading}
          onCancel={() => setUploading('')}
          onComplete={name => {
            edit('documents', {...form.documents, [uploading]: name})
            setUploading('')
          }}
        />
      </Page>
    )

  return (
    <Page
      slug="education-fund"
      className="ef"
      title="Apply"
      back={
        step === 0
          ? back
          : () => {
              setError('')
              setStep(step - 1)
            }
      }>
      <h2 className="ef-title">{programme.name}</h2>
      <Steps index={step} labels={labels} />
      {step === 0 && (
        <div className="module-panel registration-form-card">
          <Dropdown
            label="Level of study"
            value={form.level}
            options={levels}
            onChange={value => edit('level', value)}
          />
          <Dropdown
            label="School or institution"
            value={form.institution}
            options={institutions}
            onChange={value => edit('institution', value)}
          />
          <label>
            Course or class
            <input
              autoComplete="off"
              maxLength={60}
              value={form.course}
              onChange={event => edit('course', event.target.value)}
            />
          </label>
          <label>
            Latest result (CGPA or equivalent, 0 to 4)
            <input
              inputMode="decimal"
              autoComplete="off"
              maxLength={4}
              value={form.cgpa}
              onChange={event => edit('cgpa', event.target.value)}
            />
          </label>
        </div>
      )}
      {step === 1 && (
        <div className="module-panel registration-form-card">
          <label>
            Household monthly income (RM)
            <input
              inputMode="decimal"
              autoComplete="off"
              maxLength={11}
              value={form.income}
              onChange={event => edit('income', event.target.value)}
            />
          </label>
          <label>
            People who depend on that income
            <input
              inputMode="numeric"
              autoComplete="off"
              maxLength={2}
              value={form.dependants}
              onChange={event => edit('dependants', event.target.value.replace(/\D/g, ''))}
            />
          </label>
          {programme.maxIncome && (
            <small className="ef-hint">
              This programme is for households earning {money(programme.maxIncome)} a month or less.
            </small>
          )}
        </div>
      )}
      {step === 2 && (
        <div className="rw-list">
          {needed.map(name => (
            <div className="rw-item" key={name}>
              <span>
                <strong>{name}</strong>
                <small>{form.documents[name] || 'Not attached yet'}</small>
              </span>
              <Button kind="secondary" onClick={() => setUploading(name)}>
                {form.documents[name] ? 'Replace' : 'Attach'}
              </Button>
            </div>
          ))}
        </div>
      )}
      {step === 3 && (
        <div className="module-panel registration-form-card">
          <label className="check">
            <input type="checkbox" checked={form.declared} onChange={event => edit('declared', event.target.checked)} />{' '}
            I declare that the details and documents are true
          </label>
          <label className="check">
            <input type="checkbox" checked={form.consent} onChange={event => edit('consent', event.target.checked)} /> I
            agree that SKEB may share my application with {programme.sponsor}
            {programme.type === 'Zakat-funded' ? ' and the zakat authority' : ''} for review
          </label>
        </div>
      )}
      {step === 4 && (
        <FlowDetails
          rows={[
            ['Programme', programme.name],
            ['Award', money(programme.amount)],
            ['Level', form.level],
            ['Institution', form.institution],
            ['Course', form.course],
            ['Result', form.cgpa],
            ['Household income', money(parseAmount(form.income.trim())) + ' a month'],
            ['Dependants', form.dependants],
            ['Documents', needed.length + ' attached'],
            ['Deadline', fmt(programme.deadline)]
          ]}
        />
      )}
      {error && (
        <p className="notice passcode-error" role="alert">
          {error}
        </p>
      )}
      {step < 4 ? (
        <Button onClick={next}>Continue</Button>
      ) : (
        <Button onClick={submit}>
          <Icon name="check" size={18} /> Submit application
        </Button>
      )}
      {step < 4 && (
        <button type="button" className="text-button" onClick={saveDraft}>
          Save draft and leave
        </button>
      )}
    </Page>
  )
}
