'use client'

import { useState } from 'react'
import Link from 'next/link'
import { AuthShell, AUTH_ERROR, AUTH_INPUT, AUTH_LABEL, AUTH_PRIMARY } from '@/components/auth/AuthShell'
import { Icon } from '@/components/ui/Icon'

export default function ForgotPasswordPage() {
    const [email, setEmail] = useState('')
    const [error, setError] = useState('')
    const [success, setSuccess] = useState(false)
    const [loading, setLoading] = useState(false)

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault()
        setError('')
        setLoading(true)

        try {
            const res = await fetch('/api/auth/forgot-password', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ email }),
            })

            const data = await res.json()

            if (!res.ok) {
                setError(data.error || 'Failed to send reset email')
                setLoading(false)
                return
            }

            setSuccess(true)
            setLoading(false)
        } catch {
            setError('An unexpected error occurred')
            setLoading(false)
        }
    }

    if (success) {
        return (
            <AuthShell>
                <div className="grid h-12 w-12 place-items-center rounded-lg bg-brand-soft text-brand">
                    <Icon.Mail size={24} />
                </div>
                <h1 className="mt-6 text-2xl font-semibold tracking-[-0.02em] text-ink">Check your email</h1>
                <p className="mt-3 text-[15px] leading-relaxed text-ink/65">
                    We&apos;ve sent a password reset link to <span className="font-medium text-ink">{email}</span>.
                </p>
                <Link href="/login" className={`mt-8 ${AUTH_PRIMARY}`}>Back to sign in</Link>
            </AuthShell>
        )
    }

    return (
        <AuthShell
            footer={
                <>
                    Remembered it?{' '}
                    <Link href="/login" className="font-semibold text-brand underline-offset-4 hover:underline">Back to sign in</Link>
                </>
            }
        >
            <h1 className="text-2xl font-semibold tracking-[-0.02em] text-ink">Reset your password</h1>
            <p className="mt-2 text-[15px] text-ink/60">Enter your email and we&apos;ll send you a reset link.</p>

            {error && <p role="alert" className={`mt-6 ${AUTH_ERROR}`}>{error}</p>}

            <form onSubmit={handleSubmit} className="mt-7 space-y-5">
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

                <button type="submit" disabled={loading} className={AUTH_PRIMARY}>
                    {loading && <Icon.Spinner size={16} weight="bold" className="animate-spin" />}
                    {loading ? 'Sending link…' : 'Send reset link'}
                </button>
            </form>
        </AuthShell>
    )
}
