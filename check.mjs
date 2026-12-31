// Run: node check.mjs. Checks the rocket plan for each city and the swipe hit test.
import { readFileSync } from 'node:fs';
import assert from 'node:assert';
const html = readFileSync(new URL('index.html', import.meta.url), 'utf8');
const { plan, toSegment, points, CITIES, starsFor, readLink } = new Function(html.split('/* core */')[1].split('/* end core */')[0] + 'return {plan,toSegment,points,CITIES,starsFor,readLink}')();
assert.equal(toSegment(5, 3, 0, 0, 10, 0), 3);
assert.equal(toSegment(13, 4, 0, 0, 10, 0), 5);
assert.equal(toSegment(3, 4, 0, 0, 0, 0), 5);
assert(points(1) < points(3) && points(6) === points(9));
assert.deepEqual([0, 1, 2, 3].map(i => starsFor({ goals: [10, 20, 30] }, i * 10)), [0, 1, 2, 3]);
assert.deepEqual(readLink('', ''), { board: 'main', beat: 0, by: '' });
assert.deepEqual(readLink('?b=LinkedIn', '#beat=12850&by=Nadia%20%20K'), { board: 'linkedin', beat: 12850, by: 'Nadia K' });
assert.deepEqual(readLink('?b=../x', '#beat=100000&by=' + 'a'.repeat(50)), { board: 'main', beat: 0, by: 'a'.repeat(20) });
assert.equal(readLink('', '#beat=-5').beat, 0);
for (let i = 1; i < CITIES.length; i++) {
  const a = CITIES[i - 1], b = CITIES[i];
  assert(b.speed > a.speed && b.goals.every((g, k) => g > a.goals[k]), `${b.name} is not harder than ${a.name}`);
  if (a.clouds) assert(b.clouds < a.clouds, `${b.name} has no more rain than ${a.name}`);
}
let before = 0, most = 0;
for (const city of CITIES) {
  let total = 0, top = 0;
  for (let i = 0; i < 1000; i++) {
    const { rockets, clouds } = plan(city);
    total += rockets.length; top = Math.max(top, rockets.length * 120);
    assert(rockets.every(r => r.t < 30 && (r.side || (r.x > 0 && r.x < 1 && r.apex < .9))), 'rocket out of reach');
    assert(clouds.every(k => k.t < 20), 'cloud in the final countdown');
  }
  most += top;
  const mean = total / 1000;
  assert(mean > before, `${city.name} is not busier than the city before`); before = mean;
  console.log(city.name, Math.round(mean), 'rockets, goals', city.goals.join(' '));
}
assert(most < 99999, `a perfect tour (${most}) would be refused by the 99999 cap in setup.sql`);
console.log('perfect tour at most', most);
