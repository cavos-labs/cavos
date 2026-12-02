'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { AuthShell } from '@/components/auth/AuthShell'
import { Icon } from '@/components/ui/Icon'
import { createClient } from '@/lib/supabase/client'

export default function LoginPage() {
    const router = useRouter()
    const [email, setEmail] = useState('')
    const [password, setPassword] = useState('')
    const [error, setError] = useState('')
    const [notice, setNotice] = useState('')
    const [loading, setLoading] = useState(false)
    const [nextPath, setNextPath] = useState('/dashboard')
    const [passkeyLoading, setPasskeyLoading] = useState(false)
    const [showPassword, setShowPassword] = useState(false)

    useEffect(() => {
        const params = new URLSearchParams(window.location.search)
        const requestedNext = params.get('next')
        const invitedEmail = params.get('email')
        if (requestedNext?.startsWith('/') && !requestedNext.startsWith('//')) setNextPath(requestedNext)
        if (invitedEmail) setEmail(invitedEmail)
        // Set by /auth/callback after an email confirmation link.
        if (params.get('verified') === '1') setNotice('Email confirmed. Sign in to continue.')
        const callbackError = params.get('error')
        if (callbackError) setError(callbackError)
    }, [])

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault()
        setError('')
        setLoading(true)

        try {
            const res = await fetch('/api/auth/login', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ email, password }),
            })

            const data = await res.json()

            if (!res.ok) {
                setError(data.error || 'Login failed')
                setLoading(false)
                return
            }

            router.push(nextPath)
            router.refresh()
        } catch {
            setError('An unexpected error occurred')
            setLoading(false)
        }
    }

    const signInWithPasskey = async () => {
        setError('')
        setPasskeyLoading(true)
        try {
            const supabase = createClient()
            const { error: passkeyError } = await supabase.auth.signInWithPasskey()
            if (passkeyError) throw passkeyError
            router.push(nextPath)
            router.refresh()
        } catch (err) {
            setError(err instanceof Error ? err.message : 'Passkey sign-in failed')
        } finally {
            setPasskeyLoading(false)
        }
    }

    const busy = loading || passkeyLoading
    const inputCls = 'h-12 w-full rounded-md border border-line-strong bg-surface px-3.5 text-[15px] text-ink placeholder:text-ink/35 transition-[border-color,box-shadow,background-color] duration-150 hover:border-ink/25 focus:border-brand focus:bg-white focus:outline-none focus:ring-4 focus:ring-brand/12 disabled:opacity-50'

    return (
        <AuthShell
            footer={
                <>
                    New to Cavos?{' '}
                    <Link
                        href={`/register?${new URLSearchParams({ email, next: nextPath }).toString()}`}
                        className="font-semibold text-brand underline-offset-4 hover:underline"
                    >
                        Create account
                    </Link>
                </>
            }
        >
            <h1 className="text-2xl font-semibold tracking-[-0.02em] text-ink">Sign in to your account</h1>

            {notice && !error && (
                <p role="status" className="mt-6 flex items-center gap-2 rounded-md border border-line bg-surface px-3.5 py-3 text-sm text-ink">
                    <Icon.Check size={16} className="shrink-0 text-brand" />
                    {notice}
                </p>
            )}
            {error && (
                <p role="alert" className="mt-6 rounded-md border border-danger/20 bg-danger-soft px-3.5 py-3 text-sm text-danger">
                    {error}
                </p>
            )}

            <form onSubmit={handleSubmit} className="mt-7 space-y-5">
                <div>
                    <label htmlFor="email" className="mb-2 block text-sm font-medium text-ink/80">Email</label>
                    <input
                        id="email"
                        name="email"
                        type="email"
                        autoComplete="username webauthn"
                        spellCheck={false}
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        required
                        disabled={loading}
                        className={inputCls}
                    />
                </div>

                <div>
                    <div className="mb-2 flex items-baseline justify-between gap-3">
                        <label htmlFor="password" className="text-sm font-medium text-ink/80">Password</label>
                        <Link href="/forgot-password" className="text-sm font-medium text-brand underline-offset-4 hover:underline">
                            Forgot your password?
                        </Link>
                    </div>
                    <div className="relative">
                        <input
                            id="password"
                            name="password"
                            type={showPassword ? 'text' : 'password'}
                            autoComplete="current-password"
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            required
                            disabled={loading}
                            className={`${inputCls} pr-12`}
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
                </div>

                <button
                    type="submit"
                    disabled={busy}
                    className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-md bg-brand text-[15px] font-semibold text-white transition-colors duration-150 hover:bg-brand-hover active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-60"
                >
                    {loading && <Icon.Spinner size={16} weight="bold" className="animate-spin" />}
                    {loading ? 'Signing in…' : 'Sign in'}
                </button>
            </form>

            <div className="my-6 flex items-center gap-3 text-[13px] text-ink/45">
                <span className="h-px flex-1 bg-line" />
                Or sign in with
                <span className="h-px flex-1 bg-line" />
            </div>

            <button
                type="button"
                onClick={signInWithPasskey}
                disabled={busy}
                className="inline-flex h-12 w-full items-center justify-center gap-2.5 rounded-md border border-line-strong bg-white text-[15px] font-semibold text-ink transition-colors duration-150 hover:border-ink/30 hover:bg-surface disabled:cursor-not-allowed disabled:opacity-60"
            >
                {passkeyLoading ? <Icon.Spinner size={17} className="animate-spin" /> : <Icon.Key size={17} className="text-brand" />}
                {passkeyLoading ? 'Waiting for passkey…' : 'Passkey'}
            </button>
        </AuthShell>
    )
}
