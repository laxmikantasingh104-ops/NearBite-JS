import { describe, expect, it } from 'vitest';
import { calculateOpeningStatus } from '../src/utils/openingStatus.js';
import { detectImageSignature, parseImageDimensions, validateUploadedImage } from '../src/utils/imageValidator.js';

describe('Opening Status Engine', () => {
  const baseBusiness = { status: 'ACTIVE', timezone: 'Asia/Kolkata' };
  const dailyHours = [0, 1, 2, 3, 4, 5, 6].map((dayOfWeek) => ({
    dayOfWeek,
    isClosed: false,
    periods: [{ openTime: '10:00', closeTime: '22:00' }],
  }));

  it('returns OPEN when current time in business timezone is inside operating hours', () => {
    // 2026-05-06T08:00:00Z = 13:30 IST
    const now = new Date('2026-05-06T08:00:00.000Z');
    const result = calculateOpeningStatus({ business: baseBusiness, weeklyHours: dailyHours, now });
    expect(result.status).toBe('OPEN');
    expect(result.isOpen).toBe(true);
  });

  it('returns CLOSING_SOON within 45 minutes of closing', () => {
    // 2026-05-06T16:10:00Z = 21:40 IST (20 min before 22:00)
    const now = new Date('2026-05-06T16:10:00.000Z');
    const result = calculateOpeningStatus({ business: baseBusiness, weeklyHours: dailyHours, now });
    expect(result.status).toBe('CLOSING_SOON');
    expect(result.isOpen).toBe(true);
  });

  it('returns OPENING_SOON within 60 minutes of opening', () => {
    // 2026-05-06T04:00:00Z = 09:30 IST (30 min before 10:00)
    const now = new Date('2026-05-06T04:00:00.000Z');
    const result = calculateOpeningStatus({ business: baseBusiness, weeklyHours: dailyHours, now });
    expect(result.status).toBe('OPENING_SOON');
    expect(result.isOpen).toBe(false);
  });

  it('supports overnight hours crossing midnight', () => {
    const overnightHours = [0, 1, 2, 3, 4, 5, 6].map((dayOfWeek) => ({
      dayOfWeek,
      isClosed: false,
      periods: [{ openTime: '18:00', closeTime: '02:00' }],
    }));
    // 2026-05-06T19:00:00Z = 2026-05-07 00:30 IST (inside overnight spillover)
    const now = new Date('2026-05-06T19:00:00.000Z');
    const result = calculateOpeningStatus({ business: baseBusiness, weeklyHours: overnightHours, now });
    expect(result.isOpen).toBe(true);
    expect(result.status).toBe('OPEN');
  });

  it('overrides regular hours when special holiday closure applies', () => {
    // 2026-05-06T08:00:00Z = 2026-05-06 13:30 IST
    const now = new Date('2026-05-06T08:00:00.000Z');
    const result = calculateOpeningStatus({
      business: baseBusiness,
      weeklyHours: dailyHours,
      specialHours: [{ date: '2026-05-06', isClosed: true, reason: 'Festival Holiday', periods: [] }],
      now,
    });
    expect(result.status).toBe('CLOSED_TODAY');
    expect(result.isOpen).toBe(false);
    expect(result.isSpecialHour).toBe(true);
  });

  it('respects TEMPORARILY_CLOSED status', () => {
    const result = calculateOpeningStatus({
      business: { ...baseBusiness, status: 'TEMPORARILY_CLOSED', temporaryClosureReason: 'Renovation' },
      weeklyHours: dailyHours,
      now: new Date('2026-05-06T08:00:00.000Z'),
    });
    expect(result.status).toBe('CLOSED');
    expect(result.isOpen).toBe(false);
    expect(result.label).toBe('Temporarily Closed');
  });
});

describe('Image Signature & Dimension Validation', () => {
  it('rejects spoofed executable masquerading as JPEG', () => {
    const fakeExe = Buffer.from('MZ\x90\x00\x03\x00\x00\x00fake-executable-content');
    expect(detectImageSignature(fakeExe)).toBeNull();
    expect(() =>
      validateUploadedImage({ buffer: fakeExe, size: fakeExe.length, mimetype: 'image/jpeg' })
    ).toThrow(/Invalid file content/);
  });

  it('accepts valid PNG signature and extracts width/height', () => {
    const pngHeader = Buffer.alloc(24);
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]).copy(pngHeader, 0);
    pngHeader.writeUInt32BE(800, 16);
    pngHeader.writeUInt32BE(600, 20);

    expect(detectImageSignature(pngHeader)).toEqual({ mime: 'image/png', ext: 'png' });
    expect(parseImageDimensions(pngHeader, 'image/png')).toEqual({ width: 800, height: 600 });
  });
});
