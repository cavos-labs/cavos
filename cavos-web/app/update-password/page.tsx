'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { AuthShell, AUTH_ERROR, AUTH_INPUT, AUTH_LABEL, AUTH_PRIMARY } from '@/components/auth/AuthShell'
import { Icon } from '@/components/ui/Icon'

export default function UpdatePasswordPage() {
    const router = useRouter()
    const [password, setPassword] = useState('')
    const [confirmPassword, setConfirmPassword] = useState('')
    const [error, setError] = useState('')
    const [success, setSuccess] = useState(false)
    const [loading, setLoading] = useState(false)

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault()
        setError('')
        setLoading(true)

        if (password !== confirmPassword) {
            setError('Passwords do not match')
            setLoading(false)
            return
        }

        if (password.length < 8) {
            setError('Password must be at least 8 characters')
            setLoading(false)
            return
        }

        try {
            const res = await fetch('/api/auth/update-password', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ password }),
            })

            const data = await res.json()

            if (!res.ok) {
                setError(data.error || 'Failed to update password')
                setLoading(false)
                return
            }

            setSuccess(true)
            setLoading(false)

            // Redirect to dashboard after a short delay
            setTimeout(() => {
                router.push('/dashboard')
            }, 2000)
        } catch {
            setError('An unexpected error occurred')
            setLoading(false)
        }
    }

    if (success) {
        return (
            <AuthShell>
                <div role="status">
                    <div className="grid h-12 w-12 place-items-center rounded-lg bg-brand-soft text-brand">
                        <Icon.Check size={24} />
                    </div>
                    <h1 className="mt-6 text-2xl font-semibold tracking-[-0.02em] text-ink">Password updated</h1>
                    <p className="mt-3 text-[15px] leading-relaxed text-ink/65">
                        Your password has been changed. Taking you to the dashboard…
                    </p>
                </div>
            </AuthShell>
        )
    }

    return (
        <AuthShell>
            <h1 className="text-2xl font-semibold tracking-[-0.02em] text-ink">Set a new password</h1>

            {error && <p role="alert" className={`mt-6 ${AUTH_ERROR}`}>{error}</p>}

            <form onSubmit={handleSubmit} className="mt-7 space-y-5">
                <div>
                    <label htmlFor="password" className={AUTH_LABEL}>New password</label>
                    <input
                        id="password"
                        name="new-password"
                        type="password"
                        autoComplete="new-password"
                        aria-describedby="password-hint"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        required
                        disabled={loading}
                        className={AUTH_INPUT}
                    />
                    <p id="password-hint" className="mt-2 text-[13px] text-ink/50">At least 8 characters.</p>
                </div>

                <div>
                    <label htmlFor="confirmPassword" className={AUTH_LABEL}>Confirm password</label>
                    <input
                        id="confirmPassword"
                        name="confirm-password"
                        type="password"
                        autoComplete="new-password"
                        value={confirmPassword}
                        onChange={(e) => setConfirmPassword(e.target.value)}
                        required
                        disabled={loading}
                        className={AUTH_INPUT}
                    />
                </div>

                <button type="submit" disabled={loading} className={AUTH_PRIMARY}>
                    {loading && <Icon.Spinner size={16} weight="bold" className="animate-spin" />}
                    {loading ? 'Updating…' : 'Update password'}
                </button>
            </form>
        </AuthShell>
    )
}
