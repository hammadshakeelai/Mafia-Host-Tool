export type Role = 'Mafia' | 'Doctor' | 'Police/Inspector' | 'Jester' | 'Villager' | string;

export interface RoleConfig {
  name: string;
  count: number;
}

export const DEFAULT_ROLES: RoleConfig[] = [
  { name: 'Mafia', count: 1 },
  { name: 'Doctor', count: 1 },
  { name: 'Police/Inspector', count: 1 },
  { name: 'Jester', count: 0 },
  { name: 'Villager', count: 2 },
];

export function assignRoles(players: { id: string, previousRoles?: string[] }[], roleConfigs: RoleConfig[]): Record<string, string> {
  const rolePool: string[] = [];
  roleConfigs.forEach(config => {
    for (let i = 0; i < config.count; i++) {
      rolePool.push(config.name);
    }
  });

  // If we have more players than roles, fill the rest with Villagers
  while (rolePool.length < players.length) {
    rolePool.push('Villager');
  }

  // Shuffle role pool (Fisher-Yates)
  for (let i = rolePool.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [rolePool[i], rolePool[j]] = [rolePool[j], rolePool[i]];
  }

  const assignments: Record<string, string> = {};
  
  // Try to assign roles avoiding previous roles if possible
  // A simple heuristic: sort players by number of previous roles (descending)
  // For each player, find the first available role they haven't had recently
  const unassignedPlayers = [...players];
  const availableRoles = [...rolePool];

  for (const player of unassignedPlayers) {
    let assigned = false;
    const prevRoles = player.previousRoles || [];
    
    // Try to find a role they haven't had recently (last 2 games)
    const recentRoles = prevRoles.slice(-2);
    
    for (let i = 0; i < availableRoles.length; i++) {
      if (!recentRoles.includes(availableRoles[i])) {
        assignments[player.id] = availableRoles[i];
        availableRoles.splice(i, 1);
        assigned = true;
        break;
      }
    }

    // If all available roles were in their recent history, just give them the first one
    if (!assigned && availableRoles.length > 0) {
      assignments[player.id] = availableRoles[0];
      availableRoles.splice(0, 1);
    }
  }

  return assignments;
}

export const ROLE_INFO: Record<string, { image: string, description: string, rules: string }> = {
  'Mafia': {
    image: 'https://api.dicebear.com/9.x/pixel-art/svg?seed=Mafia&backgroundColor=ffdfbf',
    description: 'You are the bad guy. Eliminate the town.',
    rules: 'Wake up at night to choose a victim with other Mafia members. Try to blend in during the day.'
  },
  'Doctor': {
    image: 'https://api.dicebear.com/9.x/pixel-art/svg?seed=Doctor&backgroundColor=c0aede',
    description: 'You are the healer. Save the town.',
    rules: 'Wake up at night to choose one person to save from the Mafia. You can save yourself, but usually not twice in a row.'
  },
  'Police/Inspector': {
    image: 'https://api.dicebear.com/9.x/pixel-art/svg?seed=Police&backgroundColor=b6e3f4',
    description: 'You are the investigator. Find the Mafia.',
    rules: 'Wake up at night to investigate one person. The moderator will nod if they are Mafia, or shake their head if they are not.'
  },
  'Jester': {
    image: 'https://api.dicebear.com/9.x/pixel-art/svg?seed=Jester&backgroundColor=ffdfbf',
    description: 'You are the trickster. Get yourself killed.',
    rules: 'Your goal is to be voted out by the town during the day. If you are voted out, you win!'
  },
  'Villager': {
    image: 'https://api.dicebear.com/9.x/pixel-art/svg?seed=Villager&backgroundColor=d1d4f9',
    description: 'You are an innocent townsperson.',
    rules: 'You sleep through the night. During the day, try to figure out who the Mafia is and vote them out.'
  }
};
