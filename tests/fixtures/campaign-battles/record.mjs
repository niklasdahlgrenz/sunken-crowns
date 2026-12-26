// Writes the recordings anew. Only for a campaign that was changed on purpose; see play.mjs.
import { writeFileSync } from 'node:fs';

import { RECORDED_BATTLES, playRecordedBattle } from './play.mjs';

for (const setup of RECORDED_BATTLES) {
  const lines = playRecordedBattle(setup);
  writeFileSync(new URL(`${setup.file}.txt`, import.meta.url), `${lines.join('\n')}\n`);
  console.log(`${setup.file}: ${lines.length} lines, ${lines.at(-1)}`);
}
