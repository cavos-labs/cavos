import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { FRESH_SIGN_IN_SECONDS, signedInRecently } from './session';

describe('signedInRecently', () => {
    const now = 1_800_000_000_000;
    const at = (secondsAgo: number) => ({ issuedAt: now / 1000 - secondsAgo });

    it('accepts a token issued within the window, up to its edge', () => {
        assert.equal(signedInRecently(at(0), now), true);
        assert.equal(signedInRecently(at(FRESH_SIGN_IN_SECONDS), now), true);
    });

    it('refuses an older token, and one that says nothing of when it was issued', () => {
        assert.equal(signedInRecently(at(FRESH_SIGN_IN_SECONDS + 1), now), false);
        assert.equal(signedInRecently({ issuedAt: null }, now), false);
    });
});
