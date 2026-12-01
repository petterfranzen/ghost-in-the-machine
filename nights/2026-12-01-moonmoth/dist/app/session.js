export function hudFor(world) {
    const total = world.skyCount;
    return {
        level: `Sky ${world.skyIndex + 1} of ${total}`,
        goal: world.skyIndex === total - 1 ? 'Reach the moon' : 'Climb toward the moon',
        hint: world.sky.hint,
        progress: world.progress,
        name: world.sky.name,
    };
}
export function clearedText(world) {
    const last = world.skyIndex === world.skyCount - 1;
    return last ? 'You reached the moon.' : `${world.sky.name} cleared.`;
}
export function clearedAction(world) {
    return world.skyIndex === world.skyCount - 1 ? 'Drift on' : 'Next sky';
}
export function endingText() {
    return 'Five skies climbed. Rest here with the moon a while.';
}
