'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { AuthShell, AUTH_ERROR, AUTH_INPUT, AUTH_LABEL, AUTH_PRIMARY, AUTH_SECONDARY } from '@/components/auth/AuthShell'
import { Icon } from '@/components/ui/Icon'
import { createClient } from '@/lib/supabase/client'

export default function RegisterPage() {
    const router = useRouter()
    const [fullName, setFullName] = useState('')
    const [email, setEmail] = useState('')
    const [password, setPassword] = useState('')
    const [error, setError] = useState('')
    const [loading, setLoading] = useState(false)
    const [success, setSuccess] = useState(false)
    const [dpaAccepted, setDpaAccepted] = useState(false)
    const [nextPath, setNextPath] = useState('/dashboard')
    const [passkeyRequested, setPasskeyRequested] = useState(false)
    const [passkeySupported, setPasskeySupported] = useState(false)
    const [showPassword, setShowPassword] = useState(false)

    useEffect(() => {
        const timeoutId = window.setTimeout(() => {
            const params = new URLSearchParams(window.location.search)
            const requestedNext = params.get('next')
            const invitedEmail = params.get('email')
            if (requestedNext?.startsWith('/') && !requestedNext.startsWith('//')) setNextPath(requestedNext)
            if (invitedEmail) setEmail(invitedEmail)
            setPasskeySupported('PublicKeyCredential' in window)
        }, 0)

        return () => window.clearTimeout(timeoutId)
    }, [])

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault()
        setError('')
        setLoading(true)
        const submitter = (e.nativeEvent as SubmitEvent).submitter as HTMLButtonElement | null
        const createPasskey = submitter?.value === 'passkey'
        setPasskeyRequested(createPasskey)

        // Client-side validation
        if (password.length < 8) {
            setError('Password must be at least 8 characters')
            setLoading(false)
            return
        }

        if (!dpaAccepted) {
            setError('You must accept the Terms of Service and Data Processing Agreement to continue')
            setLoading(false)
            return
        }

        try {
            const res = await fetch('/api/auth/signup', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    email,
                    password,
                    full_name: fullName,
                    dpa_accepted: true,
                    next: nextPath,
                    create_passkey: createPasskey,
                }),
            })

            const data = await res.json()

            if (!res.ok) {
                console.error('Registration failed:', data)
                setError(data.error || 'Registration failed')
                setLoading(false)
                return
            }

            if (data.session) {
                if (createPasskey) {
                    const supabase = createClient()
                    const { error: passkeyError } = await supabase.auth.registerPasskey()
                    if (passkeyError) {
                        setError(`Your account was created, but the passkey could not be added: ${passkeyError.message}`)
                        setLoading(false)
                        return
                    }
                }
                router.push(nextPath)
                router.refresh()
                return
            }

            setSuccess(true)
        } catch {
            setError('An unexpected error occurred')
            setLoading(false)
        }
    }

    const loginHref = `/login?${new URLSearchParams({ email, next: nextPath }).toString()}`

    if (success) {
        return (
            <AuthShell>
                <div className="grid h-12 w-12 place-items-center rounded-lg bg-brand-soft text-brand">
                    <Icon.Mail size={24} />
                </div>
                <h1 className="mt-6 text-2xl font-semibold tracking-[-0.02em] text-ink">Check your email</h1>
                <p className="mt-3 text-[15px] leading-relaxed text-ink/65">
                    We&apos;ve sent a confirmation link to <span className="font-medium text-ink">{email}</span>. Please verify your email to continue
                    {passkeyRequested ? ' and create your passkey' : ''}.
                </p>
                <Link
                    href={`/login?${new URLSearchParams({
                        email,
                        next: passkeyRequested
                            ? `/setup-passkey?next=${encodeURIComponent(nextPath)}`
                            : nextPath,
                    }).toString()}`}
                    className={`mt-8 ${AUTH_PRIMARY}`}
                >
                    Go to sign in
                </Link>
            </AuthShell>
        )
    }

    return (
        <AuthShell
            footer={
                <>
                    Already have an account?{' '}
                    <Link href={loginHref} className="font-semibold text-brand underline-offset-4 hover:underline">
                        Sign in
                    </Link>
                </>
            }
        >
            <h1 className="text-2xl font-semibold tracking-[-0.02em] text-ink">Create your account</h1>

            {error && <p role="alert" className={`mt-6 ${AUTH_ERROR}`}>{error}</p>}

            <form onSubmit={handleSubmit} className="mt-7 space-y-5">
                <div>
                    <label htmlFor="fullName" className={AUTH_LABEL}>Full name</label>
                    <input
                        id="fullName"
                        name="name"
                        type="text"
                        autoComplete="name"
                        value={fullName}
                        onChange={(e) => setFullName(e.target.value)}
                        disabled={loading}
                        className={AUTH_INPUT}
                    />
                </div>

                <div>
                    <label htmlFor="email" className={AUTH_LABEL}>Email</label>
                    <input
                        id="email"
                        name="email"
                        type="email"
                        autoComplete="email"
                        spellCheck={false}
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        required
                        disabled={loading}
                        className={AUTH_INPUT}
                    />
                </div>

                <div>
                    <label htmlFor="password" className={AUTH_LABEL}>Password</label>
                    <div className="relative">
                        <input
                            id="password"
                            name="password"
                            type={showPassword ? 'text' : 'password'}
                            autoComplete="new-password"
                            aria-describedby="password-hint"
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            required
                            disabled={loading}
                            className={`${AUTH_INPUT} pr-12`}
                        />
                        <button
                            type="button"
                            onClick={() => setShowPassword((v) => !v)}
                            aria-label={showPassword ? 'Hide password' : 'Show password'}
                            aria-pressed={showPassword}
                            className="absolute right-1.5 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-md text-ink/45 transition-colors hover:text-ink"
                        >
                            {showPassword ? <Icon.EyeSlash size={18} /> : <Icon.Eye size={18} />}
                        </button>
                    </div>
                    <p id="password-hint" className="mt-2 text-[13px] text-ink/50">At least 8 characters.</p>
                </div>

                {/* DPA + ToS acceptance */}
                <label className="flex cursor-pointer items-start gap-3">
                    <input
                        type="checkbox"
                        checked={dpaAccepted}
                        onChange={(e) => setDpaAccepted(e.target.checked)}
                        disabled={loading}
                        className="mt-0.5 h-4 w-4 shrink-0 cursor-pointer rounded border-line-strong accent-brand"
                    />
                    <span className="text-[13px] leading-relaxed text-ink/60">
                        I agree to the{' '}
                        <Link href="/dpa" target="_blank" className="font-medium text-brand underline-offset-2 hover:underline">
                            Data Processing Agreement
                        </Link>
                        {' '}and{' '}
                        <Link href="/privacy" target="_blank" className="font-medium text-brand underline-offset-2 hover:underline">
                            Privacy Policy
                        </Link>
                        . I understand that Cavos acts as a Data Processor for my users&apos; data.
                    </span>
                </label>

                <button
                    type="submit"
                    name="signupMethod"
                    value="password"
                    disabled={loading || !dpaAccepted}
                    className={AUTH_PRIMARY}
                >
                    {loading && !passkeyRequested && <Icon.Spinner size={16} weight="bold" className="animate-spin" />}
                    {loading && !passkeyRequested ? 'Creating account…' : 'Create account'}
                </button>

                {passkeySupported && (
                    <>
                        <div className="flex items-center gap-3 text-[13px] text-ink/45">
                            <span className="h-px flex-1 bg-line" />
                            Or create it with
                            <span className="h-px flex-1 bg-line" />
                        </div>
                        <button
                            type="submit"
                            name="signupMethod"
                            value="passkey"
                            disabled={loading || !dpaAccepted}
                            className={AUTH_SECONDARY}
                        >
                            {loading && passkeyRequested
                                ? <Icon.Spinner size={16} weight="bold" className="animate-spin" />
                                : <Icon.Key size={17} className="text-brand" />}
                            {loading && passkeyRequested ? 'Creating account…' : 'Passkey'}
                        </button>
                        <p className="text-center text-[13px] leading-relaxed text-ink/50">
                            After verifying your email, use Touch ID, Face ID, Windows Hello, or a security key.
                        </p>
                    </>
                )}
            </form>
        </AuthShell>
    )
}
