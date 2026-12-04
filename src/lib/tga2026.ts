import type {
  LastAwardEvent,
  ParticipantRecord,
  RaceSnapshot,
  RunnerSnapshot,
} from './types';

export interface Nominee {
  label: string;
  sub: string;
}

export interface Category {
  id: string;
  name: string;
  pts: number;
  group: string;
  opts: Nominee[];
}

type RawCategory = [id: string, name: string, pts: number, opts: string[]];
type RawGroup = [groupName: string, categories: RawCategory[]];

// Extraído do artifact oficial "Bolão da Live · The Game Awards 2026"
export const GROUPS: RawGroup[] = [
  [
    'Principais',
    [
      [
        'goty',
        'Jogo do Ano',
        3,
        [
          '007 First Light',
          'Control Resonant',
          'Grand Theft Auto VI',
          'Phantom Blade Zero',
          'Resident Evil Requiem',
          'The Legend of Zelda: Ocarina of Time',
        ],
      ],
      [
        'direction',
        'Melhor Direção de Jogo',
        1,
        [
          'Control Resonant',
          'Grand Theft Auto VI',
          'Phantom Blade Zero',
          'Pragmata',
          'Resident Evil Requiem',
        ],
      ],
      [
        'narrative',
        'Melhor Narrativa',
        1,
        [
          '007 First Light',
          'Control Resonant',
          'Grand Theft Auto VI',
          'Resident Evil Requiem',
          'The Blood of Dawnwalker',
        ],
      ],
      [
        'art',
        'Melhor Direção de Arte',
        1,
        [
          'Control Resonant',
          'Grand Theft Auto VI',
          'Mouse: P.I. For Hire',
          'Phantom Blade Zero',
          'The Legend of Zelda: Ocarina of Time',
        ],
      ],
      [
        'score',
        'Melhor Trilha e Música',
        1,
        [
          'Ace Combat 8: Wings of Theve',
          'Grand Theft Auto VI',
          'Mixtape',
          'Phantom Blade Zero',
          'The Legend of Zelda: Ocarina of Time',
        ],
      ],
      [
        'audio',
        'Melhor Design de Áudio',
        1,
        [
          'Ace Combat 8: Wings of Theve',
          'Control Resonant',
          'Grand Theft Auto VI',
          'Resident Evil Requiem',
          'Star Wars: Galactic Racer',
        ],
      ],
      [
        'performance',
        'Melhor Atuação',
        1,
        [
          "Angela Sant'Albano|Grace Ashcroft · Resident Evil Requiem",
          "Liam McIntyre|Wolverine · Marvel's Wolverine",
          'Manni L. Perez|Lucia Caminos · Grand Theft Auto VI',
          'Patrick Gibson|James Bond · 007 First Light',
          'Rahul Kohli|Arjun Devraj · Saros',
        ],
      ],
      [
        'impact',
        'Games for Impact',
        1,
        [
          'Big Walk',
          'Cairn',
          'Forever Ago',
          'Life is Strange: Reunion',
          "Lily's World XD",
          'Mixtape',
        ],
      ],
      [
        'accessibility',
        'Inovação em Acessibilidade',
        1,
        [
          "Assassin's Creed Black Flag Resynced",
          'Forza Horizon 6',
          'Gears of War: E-Day',
          "Marvel's Wolverine",
          'Rhythm Heaven Groove',
        ],
      ],
    ],
  ],
  [
    'Indies',
    [
      [
        'indie',
        'Melhor Jogo Independente',
        1,
        ['Big Walk', 'Cairn', 'Denshattack', 'Mewgenics', 'Mina the Hollower'],
      ],
      [
        'debut',
        'Melhor Estreia Indie',
        1,
        ['Dressmaker', 'Esoteric Ebb', 'Orbitals', 'Replaced', 'Silver Pines'],
      ],
    ],
  ],
  [
    'Gêneros',
    [
      [
        'action',
        'Melhor Jogo de Ação',
        1,
        [
          'Ace Combat 8: Wings of Theve',
          'Gears of War: E-Day',
          'Onimusha: Way of the Sword',
          'Phantom Blade Zero',
          'Saros',
        ],
      ],
      [
        'actadv',
        'Melhor Ação/Aventura',
        1,
        [
          '007 First Light',
          'Control Resonant',
          'Grand Theft Auto VI',
          'Pragmata',
          'Resident Evil Requiem',
          'The Legend of Zelda: Ocarina of Time',
        ],
      ],
      [
        'rpg',
        'Melhor RPG',
        1,
        [
          'Final Fantasy Resonance',
          "Fire Emblem: Fortune's Weave",
          'Monster Hunter Stories 3: Twisted Reflection',
          'The Blood of Dawnwalker',
          'Trails in the Sky 2nd Chapter',
        ],
      ],
      [
        'sim',
        'Melhor Simulação/Estratégia',
        1,
        [
          'Mewgenics',
          'Planet Zoo 2',
          'Pokémon Pokopia',
          'Slay the Spire II',
          'Star Wars Zero Company',
        ],
      ],
      [
        'fighting',
        'Melhor Jogo de Luta',
        1,
        [
          '2XKO',
          'Avatar Legends: The Fighting Game',
          'Invincible VS',
          'Marvel Tōkon: Fighting Souls',
          "My Hero Academia: All's Justice",
        ],
      ],
      [
        'family',
        'Melhor Jogo para Família',
        1,
        [
          'Big Walk',
          'Lego Batman: Legacy of the Dark Knight',
          'Nintendo Switch Sports Resort',
          'Pokémon Pokopia',
          'Yoshi and the Mysterious Book',
        ],
      ],
      [
        'sports',
        'Melhor Esporte/Corrida',
        1,
        [
          'EA Sports FC 27',
          'Forza Horizon 6',
          'Nintendo Switch Sports Resort',
          'Screamer',
          'Star Wars: Galactic Racer',
        ],
      ],
      [
        'multiplayer',
        'Melhor Multiplayer',
        1,
        [
          'Big Walk',
          'Call of Duty: Modern Warfare 4',
          'Gears of War: E-Day',
          'Marathon',
          'Meccha Chameleon',
          'Orbitals',
        ],
      ],
      [
        'vr',
        'Melhor Jogo VR/AR',
        1,
        [
          'Into the Radius 2',
          'Little Nightmares VR: Altered Echoes',
          'Teenage Mutant Ninja Turtles: Empire City',
          'Thief VR: Legacy of Shadow',
        ],
      ],
      [
        'mobile',
        'Melhor Jogo Mobile',
        1,
        [
          'Arknights Endfield',
          'Monster Hunter Outlanders',
          'Neverness to Everness',
          'Pokémon Champions',
          'Where Winds Meet',
        ],
      ],
    ],
  ],
  [
    'Jogos contínuos e comunidade',
    [
      [
        'ongoing',
        'Melhor Jogo Contínuo',
        1,
        [
          'Arc Raiders',
          'Final Fantasy XIV',
          'Fortnite',
          "No Man's Sky",
          'The Witcher III: Wild Hunt',
        ],
      ],
      [
        'community',
        'Melhor Suporte à Comunidade',
        1,
        [
          'Crimson Desert',
          'Helldivers II',
          "No Man's Sky",
          'The Witcher III: Wild Hunt',
          'Warframe',
        ],
      ],
      [
        'usercreation',
        'Melhor Criação de Usuário (nova)',
        1,
        [
          "A Dream of Silence: Revamped|Baldur's Gate 3",
          'Create Aeronautics|Minecraft',
          'Nopixel V|Grand Theft Auto Online',
          'Star Wars Droid Tycoon|Fortnite',
          'TTK Testing|Roblox',
        ],
      ],
      [
        'creator',
        'Criador de Conteúdo do Ano',
        1,
        ['CDawg', 'Cellbit', 'IShowSpeed', 'lilsimsie', 'ohnePixel'],
      ],
      [
        'adaptation',
        'Melhor Adaptação',
        1,
        [
          'Cyberpunk Edgerunners (Temporada 2)',
          'Fallout (Temporada 2)',
          'Mortal Kombat II',
          'Resident Evil',
          'The Super Mario Galaxy Movie',
        ],
      ],
      [
        'anticipated',
        'Jogo Mais Aguardado',
        1,
        [
          'Fable',
          'Final Fantasy VII Revelation',
          'God of War Laufey',
          'Resident Evil Veronica',
          'The Witcher IV',
        ],
      ],
    ],
  ],
  [
    'eSports',
    [
      [
        'esgame',
        'Melhor Jogo de eSports',
        1,
        [
          'Counter-Strike 2',
          'Dota 2',
          'League of Legends',
          'Mobile Legends: Bang Bang',
          'Valorant',
        ],
      ],
      [
        'esathlete',
        'Melhor Atleta de eSports',
        1,
        ['Chovy', 'donk', 'erde', 'Yatoro', 'ZywOo'],
      ],
      [
        'esteam',
        'Melhor Time de eSports',
        1,
        [
          'Gen.G|League of Legends',
          'Loud|Valorant',
          'Team Falcons|Counter-Strike 2',
          'Team Falcons|Rocket League',
          'Team Spirit|Dota 2',
          'Team Vitality|Counter-Strike 2',
        ],
      ],
    ],
  ],
];

export const CATS: Category[] = GROUPS.flatMap(([group, list]) =>
  list.map(([id, name, pts, opts]) => ({
    id,
    name,
    pts,
    group,
    opts: opts.map((o) => {
      const [label, sub] = o.split('|');
      return { label, sub: sub || '' };
    }),
  })),
);

export const CAT_BY_ID: Record<string, Category> = Object.fromEntries(
  CATS.map((c) => [c.id, c]),
);

export const GROUP_NAMES: string[] = GROUPS.map(([g]) => g);
export const TOTAL_CATEGORIES = CATS.length; // 30
export const MAX_POINTS = CATS.reduce((sum, c) => sum + c.pts, 0); // 32

export interface DecodedBallot {
  name: string;
  picks: Record<string, number>;
  rawToken: string;
}

function decodeBase64Utf8(b64: string): string {
  if (typeof Buffer !== 'undefined') {
    return Buffer.from(b64, 'base64').toString('utf8');
  }
  const binary = atob(b64);
  const bytes = Uint8Array.from(binary, (c) => c.charCodeAt(0));
  return new TextDecoder().decode(bytes);
}

export function cleanPicks(raw: unknown): Record<string, number> {
  const out: Record<string, number> = {};
  if (!raw || typeof raw !== 'object') return out;
  const record = raw as Record<string, unknown>;
  for (const cat of CATS) {
    const val = record[cat.id];
    if (typeof val === 'number' && Number.isInteger(val) && val >= 0 && val < cat.opts.length) {
      out[cat.id] = val;
    }
  }
  return out;
}

export function cleanWinners(raw: unknown): Record<string, number> {
  return cleanPicks(raw);
}

export function decodeBallot(code: string): DecodedBallot {
  const match = code.match(/TGA26:[A-Za-z0-9+/=_-]+/);
  const fullToken = match ? match[0] : code.trim();
  const payload = fullToken.replace(/^TGA26:/, '');
  if (!payload || payload.length > 4096) {
    throw new Error('Token inválido ou grande demais');
  }
  const jsonText = decodeBase64Utf8(payload);
  const obj = JSON.parse(jsonText) as { n?: unknown; p?: unknown };
  const parts = String(obj.p ?? '').split('.');
  const picks: Record<string, number> = {};
  CATS.forEach((cat, idx) => {
    const val = parts[idx];
    if (val != null && val !== '-') {
      const n = Number.parseInt(val, 10);
      if (Number.isInteger(n) && n >= 0 && n < cat.opts.length) {
        picks[cat.id] = n;
      }
    }
  });
  const name = String(obj.n ?? '').replace(/\0/g, '').slice(0, 30).trim();
  if (!name || String(obj.n ?? '').includes('\0')) {
    throw new Error('Token sem nome válido');
  }
  return {
    name,
    picks,
    rawToken: fullToken.startsWith('TGA26:') ? fullToken : `TGA26:${fullToken}`,
  };
}

export function extractTokensFromText(input: string): string[] {
  const matches = input.match(/TGA26:[A-Za-z0-9+/=_-]+/g);
  if (matches && matches.length > 0) {
    return matches;
  }
  const trimmed = input.trim();
  return trimmed ? [trimmed] : [];
}

export function guessTwitchUsername(name: string): string {
  return name
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-zA-Z0-9_]/g, '')
    .toLowerCase()
    .slice(0, 25);
}

export function computeRaceSnapshot(
  participants: ParticipantRecord[],
  winners: Record<string, number>,
  lastEvent: LastAwardEvent | null,
): RaceSnapshot {
  const validWinners = cleanWinners(winners);
  const decidedCount = Object.keys(validWinners).length;

  const scored = participants.map((p) => {
    let pts = 0;
    let hits = 0;
    for (const [catId, winIdx] of Object.entries(validWinners)) {
      const cat = CAT_BY_ID[catId];
      if (!cat) continue;
      if (p.picks[catId] === winIdx) {
        pts += cat.pts;
        hits += 1;
      }
    }
    return { participant: p, pts, hits };
  });

  const sorted = [...scored].sort(
    (a, b) =>
      b.pts - a.pts ||
      b.hits - a.hits ||
      a.participant.name.localeCompare(b.participant.name, 'pt-BR'),
  );

  const rankById = new Map<string, number>();
  let currentRank = 0;
  let lastKey = '';
  sorted.forEach((row, idx) => {
    const key = `${row.pts}:${row.hits}`;
    if (key !== lastKey) {
      currentRank = idx + 1;
      lastKey = key;
    }
    rankById.set(row.participant.id, currentRank);
  });

  const topPts = sorted[0]?.pts ?? 0;
  const secondPts = sorted[1]?.pts ?? 0;
  const remainingPossiblePts = CATS.reduce(
    (sum, c) => (validWinners[c.id] == null ? sum + c.pts : sum),
    0,
  );

  const mathematicallyClinched =
    decidedCount > 0 &&
    participants.length > 1 &&
    topPts > 0 &&
    topPts > secondPts + remainingPossiblePts;
  const isFinished = decidedCount >= TOTAL_CATEGORIES || mathematicallyClinched;

  const maxScalePts = isFinished
    ? Math.max(1, topPts)
    : Math.min(MAX_POINTS, Math.max(6, topPts + 2));

  const latestCatId = lastEvent?.catId ?? null;
  const latestWinnerIdx = latestCatId != null ? validWinners[latestCatId] : undefined;
  const latestPts = latestCatId != null ? (CAT_BY_ID[latestCatId]?.pts ?? 1) : 0;

  const runners: RunnerSnapshot[] = scored.map(({ participant, pts, hits }) => {
    const rank = rankById.get(participant.id) ?? 1;
    const isChampion = isFinished && rank === 1 && pts > 0;
    const justScoredPts =
      latestCatId && latestWinnerIdx != null && participant.picks[latestCatId] === latestWinnerIdx
        ? latestPts
        : 0;

    let progressPct = maxScalePts > 0 ? (pts / maxScalePts) * 94 : 0;
    if (isChampion) {
      progressPct = 106;
    } else if (isFinished) {
      progressPct = Math.min(91, maxScalePts > 0 ? (pts / maxScalePts) * 91 : 0);
    } else {
      progressPct = Math.min(93, progressPct);
    }

    return {
      participant,
      pts,
      hits,
      rank,
      justScoredPts,
      progressPct,
      isChampion,
    };
  });

  const champions = [...runners]
    .filter((r) => r.isChampion)
    .sort((a, b) => a.participant.sortOrder - b.participant.sortOrder);

  return {
    runners,
    champions,
    isFinished,
    decidedCount,
    maxScalePts,
    remainingPossiblePts,
  };
}
