import { useState } from 'react'
import { DEFAULT_LANG, dictionaries } from '../i18n/dictionaries'
import { useT } from '../i18n/i18n'
import { appPublicUrl, isShareableUrl, rememberAppPublicUrl } from '../lib/appUrl'
import { Button, Dialog, Field, Input } from './ui'
import { CheckIcon, CopyIcon } from './icons'

export interface PasswordReveal {
  displayName: string
  username: string
  password: string
}

/**
 * Shown once after create/reset — copy it or hand it over via WhatsApp.
 *
 * The message is built in the app's shipping language (DEFAULT_LANG), not the
 * owner's current toggle: the recipient is an employee, and that is the
 * language their own screen will come up in. The link is editable because the
 * owner may be signed in on localhost, where the origin is useless to anyone
 * else.
 */
export function PasswordRevealDialog({
  reveal,
  onClose,
}: {
  reveal: PasswordReveal | null
  onClose: () => void
}) {
  const { t } = useT()
  const [copied, setCopied] = useState(false)
  const [url, setUrl] = useState(appPublicUrl)
  if (!reveal) return null

  const shipping = dictionaries[DEFAULT_LANG]
  const shareable = isShareableUrl(url)
  const message = [
    shipping.owner.shareIntro.replace('{name}', reveal.displayName),
    url,
    '',
    `*${shipping.username}:* ${reveal.username}`,
    `*${shipping.password}:* ${reveal.password}`,
    '',
    shipping.owner.shareHowTo,
    '',
    shipping.owner.shareHint,
  ].join('\n')
  const whatsappUrl = `https://wa.me/?text=${encodeURIComponent(message)}`

  const copy = async () => {
    await navigator.clipboard.writeText(message)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  return (
    <Dialog open onClose={onClose} title={reveal.displayName}>
      <p className="mb-3 text-sm text-stone-500">{t.owner.revealNote}</p>
      <p className="mb-1 rounded-xl bg-stone-100 px-3 py-2.5 text-center font-mono text-lg font-semibold tracking-wide">
        {reveal.password}
      </p>
      <p className="mb-4 text-center text-xs text-stone-400">
        {t.username}: {reveal.username}
      </p>

      <div className="mb-4">
        <Field label={t.owner.shareLink}>
          <Input
            value={url}
            onChange={(event) => {
              setUrl(event.target.value)
              rememberAppPublicUrl(event.target.value)
            }}
            autoCapitalize="none"
            autoCorrect="off"
            spellCheck={false}
          />
        </Field>
        {!shareable && (
          <p className="mt-2 rounded-xl bg-amber-50 px-3 py-2 text-xs text-amber-700 ring-1 ring-amber-200">
            {t.owner.shareLocalWarning}
          </p>
        )}
      </div>

      <div className="flex gap-2">
        <Button variant="secondary" className="flex-1" onClick={copy}>
          {copied ? <CheckIcon className="size-4" /> : <CopyIcon className="size-4" />}
          {copied ? t.copied : t.copy}
        </Button>
        <a
          href={whatsappUrl}
          target="_blank"
          rel="noreferrer"
          className="inline-flex h-11 flex-1 items-center justify-center gap-2 rounded-xl bg-emerald-600 font-medium text-white transition hover:bg-emerald-700"
        >
          WhatsApp
        </a>
      </div>
    </Dialog>
  )
}
