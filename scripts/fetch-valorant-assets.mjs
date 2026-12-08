import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const agentsDir = path.join(rootDir, 'public', 'assets', 'agents');
const ranksDir = path.join(rootDir, 'public', 'assets', 'ranks');

fs.mkdirSync(agentsDir, { recursive: true });
fs.mkdirSync(ranksDir, { recursive: true });

async function downloadFile(url, dest) {
  if (fs.existsSync(dest) && fs.statSync(dest).size > 1000) {
    return;
  }
  const res = await fetch(url);
  if (!res.ok) {
    throw new Error(`Failed ${url}: ${res.status}`);
  }
  const buffer = Buffer.from(await res.arrayBuffer());
  fs.writeFileSync(dest, buffer);
}

const SLUG_MAP = {
  omen: 'omen',
  jett: 'jett',
  viper: 'viper',
  brimstone: 'brimstone',
  clove: 'clove',
  reyna: 'reyna',
  sage: 'sage',
  sova: 'sova',
  killjoy: 'killjoy',
  cypher: 'cypher',
  raze: 'raze',
  breach: 'breach',
  phoenix: 'phoenix',
  skye: 'skye',
  kay_o: 'kayo',
  'kay/o': 'kayo',
  chamber: 'chamber',
  fade: 'fade',
  gekko: 'gekko',
  iso: 'iso',
  vyse: 'vyse',
  tejo: 'tejo',
  astra: 'astra',
  harbor: 'harbor',
  deadlock: 'deadlock',
  neon: 'neon',
  yoru: 'yoru',
  waylay: 'waylay',
};

const RANK_SLUGS = {
  15: 'platina-1',
  16: 'platina-2',
  17: 'platina-3',
  18: 'diamante-1',
  19: 'diamante-2',
  20: 'diamante-3',
  21: 'ascendente-1',
  22: 'ascendente-2',
  23: 'ascendente-3',
  24: 'imortal-1',
  25: 'imortal-2',
  26: 'imortal-3',
  27: 'radiante',
  12: 'ouro-1',
  13: 'ouro-2',
  14: 'ouro-3',
};

async function main() {
  console.log('Fetching Valorant agents...');
  const agentsRes = await fetch('https://valorant-api.com/v1/agents?isPlayableCharacter=true');
  if (!agentsRes.ok) throw new Error(`Agents API status ${agentsRes.status}`);
  const agentsJson = await agentsRes.json();

  let downloadedAgents = 0;
  for (const agent of agentsJson.data || []) {
    const rawName = (agent.displayName || '').toLowerCase();
    const slug = SLUG_MAP[rawName] || rawName.replace(/[^a-z0-9]/g, '');
    if (agent.displayIcon) {
      await downloadFile(agent.displayIcon, path.join(agentsDir, `icon-${slug}.png`));
    }
    const portraitUrl = agent.fullPortrait || agent.fullPortraitV2 || agent.bustPortrait;
    if (portraitUrl) {
      await downloadFile(portraitUrl, path.join(agentsDir, `full-${slug}.png`));
    }
    downloadedAgents++;
  }
  console.log(`Agents processed: ${downloadedAgents}`);

  console.log('Fetching Valorant competitive tiers...');
  const tiersRes = await fetch('https://valorant-api.com/v1/competitivetiers');
  if (!tiersRes.ok) throw new Error(`Tiers API status ${tiersRes.status}`);
  const tiersJson = await tiersRes.json();
  const episodes = tiersJson.data || [];
  const latest = episodes[episodes.length - 1];
  let downloadedRanks = 0;
  for (const tier of latest?.tiers || []) {
    const slug = RANK_SLUGS[tier.tier];
    if (slug && tier.largeIcon) {
      await downloadFile(tier.largeIcon, path.join(ranksDir, `${slug}.png`));
      downloadedRanks++;
    }
  }
  console.log(`Ranks processed: ${downloadedRanks}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
