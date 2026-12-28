'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const A = require('../src/astro.js');
const near = (a, b, eps = 1e-9) => assert.ok(Math.abs(a - b) < eps, `${a} != ${b}`);

test('norm360 wraps negatives and full turns', () => {
  assert.equal(A.norm360(370), 10);
  assert.equal(A.norm360(-10), 350);
  assert.equal(A.norm360(360), 0);
  assert.equal(A.norm360(-720), 0);
});

test('DMS formatting carries seconds and minutes', () => {
  assert.equal(A.formatDMS(123.455), '123\u00b027\'18"');
  assert.equal(A.formatDMS(29.999999), '30\u00b000\'00"');
  assert.equal(A.formatDMS(10.9999, { minutesOnly: true }), '11\u00b000\'');
  assert.equal(A.formatDMS(-5.5), '-5\u00b030\'00"');
  assert.equal(A.formatLongitude(359.99999), '0\u00b000\'00"');
});

test('zodiac conversion, including sign boundaries', () => {
  assert.equal(A.toZodiac(0).sign, 'Aries');
  assert.equal(A.toZodiac(135.45).text, '15\u00b027\'00" Leo');
  assert.equal(A.toZodiac(29.99999999).sign, 'Taurus');
  assert.equal(A.toZodiac(359.5).sign, 'Pisces');
  assert.equal(A.toZodiac(-30).sign, 'Pisces');
  assert.equal(A.toZodiac(280.5).short, '10Cp30');
});

test('parses decimal, DMS and zodiac notations', () => {
  near(A.parseLongitude('123.456'), 123.456);
  near(A.parseLongitude('123\u00b027\'18"'), 123.455);
  near(A.parseLongitude('123 27 18'), 123.455);
  near(A.parseLongitude('15\u00b027\' Leo'), 135.45);
  near(A.parseLongitude('Leo 15\u00b027\''), 135.45);
  near(A.parseLongitude('15 Leo 27'), 135.45);
  near(A.parseLongitude('15Le27\'18'), 135.455);
  near(A.parseLongitude('2 sag 30'), 242.5);
  near(A.parseLongitude('\u264c 15'), 135);
  near(A.parseLongitude('12\u00b030\u2032 Aries'), 12.5, 1e-9);
  near(A.parseLongitude('12\u00b030\u203215\u2033'), 12.5041666666, 1e-6);
  near(A.parseLongitude('12\u00b030" Aries'), 12 + 30 / 3600, 1e-9);
  near(A.parseLongitude('-10'), 350);
});

test('rejects invalid input', () => {
  assert.throws(() => A.parseLongitude('31 Leo'), /out of range|below 30/);
  assert.throws(() => A.parseLongitude('10 Xyz 5'), /Unknown sign|Cannot read/);
  assert.throws(() => A.parseLongitude('10\u00b075\''), /below 60|Cannot read/);
  assert.throws(() => A.parseLongitude(''), /Empty/);
});

test('separation takes the shorter arc and midpoint follows it', () => {
  assert.equal(A.separation(350, 10), 20);
  assert.equal(A.separation(10, 190), 180);
  assert.equal(A.separation(0, 0), 0);
  assert.equal(A.midpoint(350, 20), 5);
  assert.equal(A.midpoint(10, 50), 30);
});

test('major aspects with default orbs', () => {
  assert.equal(A.findAspect(10, 15).aspect, 'conjunction');
  assert.equal(A.findAspect(0, 62).aspect, 'sextile');
  assert.equal(A.findAspect(0, 65).aspect, null);
  assert.equal(A.findAspect(100, 10).aspect, 'square');
  assert.equal(A.findAspect(5, 245).aspect, 'trine');
  assert.equal(A.findAspect(355, 172).aspect, 'opposition');
  near(A.findAspect(355, 172).deviation, 3);
});

test('custom orbs and minor aspects', () => {
  assert.equal(A.findAspect(0, 96, { orbs: { square: 5 } }).aspect, null);
  assert.equal(A.findAspect(0, 96, { orbs: { square: 6 } }).aspect, 'square');
  assert.equal(A.findAspect(0, 151).aspect, null);
  assert.equal(A.findAspect(0, 151, { minor: true }).aspect, 'quincunx');
  const exact = A.findAspect(0, 120);
  assert.equal(exact.strength, 1);
});

test('applying and separating from daily speeds', () => {
  assert.equal(A.findAspect(10, 128, { speedA: 1, speedB: 0.1 }).motion, 'separating');
  assert.equal(A.findAspect(10, 128, { speedA: -0.5, speedB: 0.1 }).motion, 'applying');
  assert.equal(A.findAspect(0, 85, { speedA: -1, speedB: 0 }).motion, 'applying');
  assert.equal(A.findAspect(0, 85, { speedA: 1, speedB: 0 }).motion, 'separating');
});

test('point list parsing and grid', () => {
  const { points, errors } = A.parsePoints('Sun 280.5\nMoon: 15 Leo 27\nMars=12\u00b030\' Aries\nNorth Node 10 Cancer\n# comment\nBad xyz');
  assert.deepEqual(points.map((p) => p.name), ['Sun', 'Moon', 'Mars', 'North Node']);
  near(points[3].lon, 100);
  assert.equal(errors.length, 1);
  const grid = A.aspectGrid(points);
  assert.equal(grid.length, 6);
  const sunNode = grid.find((g) => g.a === 'Sun' && g.b === 'North Node');
  assert.equal(sunNode.aspect, 'opposition');
});
