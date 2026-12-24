import {useState} from 'react'
import {Button, Icon} from '../../components/ui'
import {Dropdown} from '../../components/Dropdown'
import {money} from '../../lib/demo'
import {Page} from '../market/parts'
import {shrinkPhoto} from '../market/photo'
import {fmt, hoursText, isFood, sellerCategories, sellerKinds, shopOf, weekDays} from '../market/data'

/* The shop's settings: what buyers see in SKEB Market and how orders reach them. */

const prepTimes = ['10 minutes', '20 minutes', '30 minutes', '1 hour', 'Same day', 'Next day']
const titles = {
  profile: 'Shop profile',
  contact: 'Location and contact',
  hours: 'Opening hours',
  delivery: 'Pickup and delivery',
  halal: 'Halal certificate'
}

/* The Shop tab: open or closed, then one row for each group of settings. */
export function ShopMenu({seller, save, open}) {
  const shop = shopOf(seller)
  const halal = seller.certPending
    ? 'Waiting for SKEB check'
    : seller.cert
      ? 'Valid until ' + fmt(seller.cert.expires)
      : 'Not added'
  const rows = [
    ['profile', shop.name, shop.category],
    ['contact', 'Location and contact', shop.area],
    ['hours', 'Opening hours', hoursText(shop)],
    ['delivery', 'Pickup and delivery', shop.delivery ? 'Pickup and delivery' : 'Pickup only'],
    ['halal', 'Halal certificate', halal]
  ]
  return (
    <>
      <label className="sl-switch">
        <span>
          <strong>{seller.paused ? 'Shop is closed' : 'Shop is open'}</strong>
          <small>{seller.paused ? 'Buyers can look but cannot order.' : 'Buyers can order now.'}</small>
        </span>
        <input
          type="checkbox"
          role="switch"
          checked={!seller.paused}
          onChange={event => save({paused: !event.target.checked})}
        />
      </label>
      {shop.afterHours && !seller.paused && (
        <p className="notice" role="status">
          Buyers see your shop as closed: it is outside your opening hours.
        </p>
      )}
      {isFood(shop) && (
        <label className="sl-switch">
          <span>
            <strong>Busy</strong>
            <small>Adds 15 minutes to the preparation time buyers see.</small>
          </span>
          <input
            type="checkbox"
            role="switch"
            checked={Boolean(seller.busy)}
            onChange={event => save({busy: event.target.checked})}
          />
        </label>
      )}
      <ul className="sl-list" aria-label="Shop settings">
        {rows.map(([key, title, sub]) => (
          <li key={key}>
            <button type="button" className="sl-setting" onClick={() => open(key)}>
              {key === 'profile' &&
                (seller.photo ? (
                  <img className="sl-logo" src={seller.photo} alt="" />
                ) : (
                  <span className="sl-logo" aria-hidden="true">
                    <Icon name="store" size={20} />
                  </span>
                ))}
              <span>
                <strong>{title}</strong>
                <small>{sub}</small>
              </span>
              <Icon name="chevron" size={18} />
            </button>
          </li>
        ))}
      </ul>
    </>
  )
}

function Photo({label, hint, value, wide, choose, clear}) {
  return (
    <div className="sl-upload">
      <strong>{label}</strong>
      <small>{hint}</small>
      {value ? (
        <img className={wide ? 'sl-cover' : 'sl-avatar'} src={value} alt={label} />
      ) : (
        <span className={wide ? 'sl-cover' : 'sl-avatar'} aria-hidden="true">
          <Icon name={wide ? 'bag' : 'home'} />
        </span>
      )}
      <label className="sl-file">
        {value ? 'Change photo' : 'Upload photo'}
        <input type="file" accept="image/*" onChange={choose} />
      </label>
      {value && (
        <button type="button" className="sl-remove" onClick={clear}>
          Remove photo
        </button>
      )}
    </div>
  )
}

export function ShopSetting({section, seller, save, back, go, today, balanceNote}) {
  const shop = shopOf(seller)
  const [form, setForm] = useState(() => ({
    name: shop.name,
    kind: shop.kind,
    category: shop.category,
    about: shop.about,
    photo: seller.photo || '',
    cover: seller.cover || '',
    area: shop.area,
    phone: seller.phone || '',
    email: seller.email || '',
    days: shop.days,
    opensAt: shop.opensAt,
    closesAt: shop.closesAt,
    prep: shop.prep,
    delivery: shop.delivery,
    certNumber: seller.certPending?.number || seller.cert?.number || '',
    certExpires: seller.certPending?.expires || seller.cert?.expires || ''
  }))
  const [error, setError] = useState('')
  const edit = (field, value) => {
    setForm(previous => ({...previous, [field]: value}))
    setError('')
  }
  const text = (field, label, props = {}) => (
    <label>
      {label}
      <input autoComplete="off" value={form[field]} onChange={event => edit(field, event.target.value)} {...props} />
    </label>
  )

  const choose = field => async event => {
    const file = event.target.files[0]
    event.target.value = ''
    if (!file) return
    if (!file.type.startsWith('image/')) {
      setError('Choose a picture file (JPG or PNG).')
      return
    }
    try {
      edit(field, await shrinkPhoto(file))
    } catch {
      setError('That picture could not be read. Try another one.')
    }
  }

  function check() {
    if (section === 'profile') {
      if (form.name.trim().length < 3) return 'Enter the shop name.'
      if (form.about.trim().length < 10) return 'Describe what you sell (at least 10 characters).'
    }
    if (section === 'contact') {
      if (form.area.trim().length < 3) return 'Enter where buyers find you.'
      if (form.phone && !/^\+?60?1\d{8,9}$|^01\d{8,9}$/.test(form.phone.replace(/[\s-]/g, '')))
        return 'Enter a Malaysian mobile number.'
      if (form.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) return 'Enter a valid email address.'
    }
    if (section === 'hours') {
      if (!form.days.length) return 'Choose at least one day.'
      if (!form.opensAt || !form.closesAt || form.opensAt >= form.closesAt)
        return 'The closing time must be after the opening time.'
    }
    if (section === 'halal') {
      if (form.certNumber.trim().length < 4 || !form.certExpires)
        return 'Enter the certificate number and its expiry date.'
      if (form.certExpires < today) return 'That certificate has expired. Renew it first.'
    }
    return ''
  }
  const fields = {
    profile: ['name', 'kind', 'category', 'about', 'photo', 'cover'],
    contact: ['area', 'phone', 'email'],
    hours: ['days', 'opensAt', 'closesAt', 'prep'],
    delivery: ['delivery']
  }
  function submit(event) {
    event.preventDefault()
    const found = check()
    if (found) {
      setError(found)
      return
    }
    if (section === 'halal')
      save({certPending: {number: form.certNumber.trim(), expires: form.certExpires}, cert: null})
    else {
      const patch = Object.fromEntries(
        fields[section].map(key => [key, typeof form[key] === 'string' ? form[key].trim() : form[key]])
      )
      if (section === 'profile') {
        patch.shopName = patch.name
        delete patch.name
      }
      save(patch)
    }
    back()
  }

  return (
    <Page slug="business" className="sl" title={titles[section]} back={back} go={go}>
      <form id="shop-setting" className="registration-form-card sl-form" onSubmit={submit} noValidate>
        {section === 'profile' && (
          <>
            <Photo
              label="Shop picture"
              hint="Shown next to your shop name."
              value={form.photo}
              choose={choose('photo')}
              clear={() => edit('photo', '')}
            />
            <Photo
              label="Cover picture"
              hint="The wide picture at the top of your shop."
              value={form.cover}
              wide
              choose={choose('cover')}
              clear={() => edit('cover', '')}
            />
            {text('name', 'Shop name', {maxLength: 60})}
            <Dropdown
              label="Type of seller"
              value={form.kind}
              options={sellerKinds}
              onChange={value => edit('kind', value)}
            />
            <Dropdown
              label="Category"
              value={form.category}
              options={sellerCategories}
              onChange={value => edit('category', value)}
            />
            <label>
              About your shop
              <textarea
                rows={3}
                maxLength={160}
                value={form.about}
                onChange={event => edit('about', event.target.value)}
              />
            </label>
          </>
        )}
        {section === 'contact' && (
          <>
            {text('area', 'Pickup place or area', {maxLength: 80})}
            {text('phone', 'Mobile number (optional)', {type: 'tel', inputMode: 'tel', maxLength: 16})}
            {text('email', 'Email (optional)', {type: 'email', maxLength: 60})}
          </>
        )}
        {section === 'hours' && (
          <>
            <div className="sl-days" role="group" aria-label="Open days">
              {weekDays.map(day => (
                <button
                  type="button"
                  key={day}
                  aria-pressed={form.days.includes(day)}
                  onClick={() =>
                    edit(
                      'days',
                      weekDays.filter(name => (name === day ? !form.days.includes(day) : form.days.includes(name)))
                    )
                  }>
                  {day}
                </button>
              ))}
            </div>
            {text('opensAt', 'Opens', {type: 'time'})}
            {text('closesAt', 'Closes', {type: 'time'})}
            <Dropdown
              label="Time to prepare an order"
              value={form.prep}
              options={prepTimes}
              onChange={value => edit('prep', value)}
            />
            <p className="rw-note">
              {isFood(shop) ? 'Your shop closes by itself outside these hours.' : 'Buyers see these hours.'} To stop
              orders now, close the shop on the Shop tab.
            </p>
          </>
        )}
        {section === 'delivery' && (
          <>
            <p className="rw-note">Pickup is always on. Buyers collect from {shop.area}.</p>
            <label className="check">
              <input
                type="checkbox"
                checked={form.delivery}
                onChange={event => edit('delivery', event.target.checked)}
              />{' '}
              I also deliver
            </label>
            {form.delivery && (
              <p className="rw-note">
                SKEB charges buyers {money(500)} for delivery, free over {money(8000)}. {balanceNote}
              </p>
            )}
          </>
        )}
        {section === 'halal' && (
          <>
            <p className="rw-note">The halal mark shows only after SKEB checks the certificate.</p>
            {text('certNumber', 'Certificate number', {maxLength: 30})}
            {text('certExpires', 'Expiry date', {type: 'date', min: today})}
            {seller.certPending && (
              <div className="mk-demo">
                <small>Demo only: answer as the SKEB admin</small>
                <button
                  type="button"
                  onClick={() => {
                    save({
                      cert: {...seller.certPending, issuer: 'Sample Halal Authority', checked: today},
                      certPending: null
                    })
                    back()
                  }}>
                  Approve certificate
                </button>
              </div>
            )}
          </>
        )}
      </form>
      {error && (
        <p className="notice passcode-error" role="alert">
          {error}
        </p>
      )}
      <Button type="submit" form="shop-setting">
        {section === 'halal' ? 'Send for check' : 'Save changes'}
      </Button>
    </Page>
  )
}
