// The medals: five counters with steps. Used by the goals page and the profile.
import { routeBadges, routes } from '../road.js';

export function medalLines(player) {
  const unique = Object.values(player.cards).filter(count => count > 0).length;
  const badges = routes.reduce((sum, route) => sum + routeBadges(player, route), 0);
  return [
    ['package', 'Boosters ouverts', player.opened, [1, 10, 50, 100, 250]], ['layers', 'Cartes différentes', unique, [10, 50, 200, 1000, 3000]],
    ['recycle', 'Doublons recyclés', player.recycled, [1, 10, 50, 100]], ['gamepad-2', 'Jeux gagnés', player.wins, [1, 3, 10, 30, 100]],
    ['trophy', 'Badges d’arène', badges, [1, 5, 13, 50, 100]],
  ].map(([icon, label, value, steps]) => ({ icon, label, value, steps, reached: steps.filter(step => value >= step).length }));
}
