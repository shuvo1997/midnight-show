// Run: node check.mjs. Checks the rocket plan for each city and the swipe hit test.
import { readFileSync } from 'node:fs';
import assert from 'node:assert';
const html = readFileSync(new URL('index.html', import.meta.url), 'utf8');
const { plan, toSegment, points, CITIES, starsFor } = new Function(html.split('/* core */')[1].split('/* end core */')[0] + 'return {plan,toSegment,points,CITIES,starsFor}')();
assert.equal(toSegment(5, 3, 0, 0, 10, 0), 3);
assert.equal(toSegment(13, 4, 0, 0, 10, 0), 5);
assert.equal(toSegment(3, 4, 0, 0, 0, 0), 5);
assert(points(1) < points(3) && points(6) === points(9));
assert.deepEqual([0, 1, 2, 3].map(i => starsFor({ goals: [10, 20, 30] }, i * 10)), [0, 1, 2, 3]);
let before = 0;
for (const city of CITIES) {
  let total = 0;
  for (let i = 0; i < 1000; i++) {
    const { rockets, clouds } = plan(city);
    total += rockets.length;
    assert(rockets.every(r => r.t < 30 && (r.side || (r.x > 0 && r.x < 1 && r.apex < .9))), 'rocket out of reach');
    assert(clouds.every(k => k.t < 20), 'cloud in the final countdown');
  }
  const mean = total / 1000;
  assert(mean > before, `${city.name} is not busier than the city before`); before = mean;
  console.log(city.name, Math.round(mean), 'rockets, goals', city.goals.join(' '));
}
