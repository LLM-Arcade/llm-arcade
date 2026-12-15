#include "../native/cabinet.hpp"
#include "../rail-yard/route.hpp"

namespace {
constexpr int Capacity = 48;
constexpr double Eye = 1.55, Horizon = .43, Reach = 2.45;
enum Kind { Walker = 1, Runner, Conductor, Bellkeeper, Switchjack, Stoker };
constexpr double AlarmWindow = 2.6;
constexpr int InterruptHits = 3;
struct Zombie {
    int kind, hp;
    double x, z, speed, reaction, flank, recoil;
};
Zombie mob[Capacity];
int waveNumber, pending, alive, kills, health, charge, chain, longest, power, haste;
int siphon, stasis, capacitor, bosses, stops, waveStops, bellHits, bossMax, fanKills, zone;
double bellDelay, bellTimer, frozen, silenced, markedX;
double clockTime, spawnDelay, nextShot, hurt, immunity, pulseTime, chainTime, spark;
double aimX, aimY, playerX, horizontal, vertical, shotFlash;
bool started, held, tapped, choosing, fan, junction;

double min(double a, double b) { return a < b ? a : b; }
double max(double a, double b) { return a > b ? a : b; }
double clamp(double value, double lo, double hi) { return min(hi, max(lo, value)); }
bool isBoss(int kind) { return kind >= Bellkeeper; }
int guardian(int district) {
    if (district == Redrock) return Bellkeeper;
    return district == Hollow || district == Ember ? Switchjack : Stoker;
}
double sizeOf(int kind) { return isBoss(kind) ? 1.68 : kind == Conductor ? 1.29 : kind == Runner ? .86 : 1; }
void addPoints(int n) { points = static_cast<int>(min(99999999, points + n)); }
int pulseCost() { return 8 - capacitor; }
int bossLife() { return isBoss(mob[0].kind) ? mob[0].hp : 0; }

void takeDamage(int amount) {
    health -= amount;
    hurt = .28;
    immunity = .52;
    chain = 0;
    if (health <= 0) {
        health = 0;
        outcome = -1;
    }
}

void interrupt() {
    bellTimer = 0;
    bellDelay = 3;
    silenced = 1;
    ++stops;
    // A lone Switchjack can be dodged forever. Only the first counter
    // against each guardian pays; later counters still avert the attack.
    if (++waveStops == 1) addPoints(150);
}

// All guardians reserve slot zero. Switchjack marks where you stood at
// the whistle. The Stoker calls reinforcements instead of doing damage.
void updateGuardian(double dt) {
    if (!bossLife()) return;
    if (bellTimer > 0) {
        bellTimer = max(0, bellTimer - dt);
        if (!bellTimer) {
            if (mob[0].kind == Switchjack && __builtin_fabs(playerX - markedX) >= 1.25) {
                interrupt();
                return;
            }
            if (mob[0].kind == Stoker) pending += 4;
            else takeDamage(mob[0].kind == Switchjack ? 30 : 22);
            bellDelay = 2.5;
        }
    } else if ((bellDelay -= dt) <= 0) {
        bellTimer = AlarmWindow;
        markedX = playerX;
        bellHits = 0;
    }
}

void spawn(double depth, double x) {
    for (auto& m : mob) {
        if (m.kind) continue;
        const int dice = roll(100);
        const int kind = waveNumber >= 3 && dice < 17 ? Conductor :
                         waveNumber >= 2 && dice < 43 ? Runner : Walker;
        const int hp = (kind == Conductor ? 7 : kind == Runner ? 2 : 3) + (waveNumber - 1) / 4;
        const double pace = (kind == Runner ? 2.35 : kind == Walker ? 1.17 : .93)
                          + min(1.85, waveNumber * .074) + .01 * roll(22);
        const double flank = (roll(5) - 2) * .52;
        m = {kind, hp, x, depth, pace, 0, flank, 0};
        --pending;
        ++alive;
        return;
    }
}

void beginWave() {
    ++waveNumber;
    choosing = junction = false;
    held = tapped = false;
    pending = static_cast<int>(min(150, 10 + waveNumber * 4));
    spawnDelay = .72;
    chain = 0;
    nextShot = shotFlash = hurt = immunity = pulseTime = spark = 0;
    bellTimer = frozen = silenced = 0;
    bellDelay = 1.25;
    waveStops = bellHits = bossMax = 0;
    playerX = 0;
    if (waveNumber % 3 == 0) {
        bossMax = 34 + waveNumber * 6;
        mob[0] = {guardian(zone), bossMax, 0, 9.5, .55, 0, 0, 0};
        --pending;
        ++alive;
    } else {
        spawn(6.8, 0);
    }
    spawn(8, -2.55);
    spawn(8.9, 2.76);
    spawn(11.4, -4.45);
    spawn(12.3, 4.5);
    spawn(13.7, -1.35);
    spawn(15.4, 1.55);
}

void hit(Zombie& m, int damage, bool fromPulse) {
    if (isBoss(m.kind) && bellTimer > 0) {
        if (fromPulse || (m.kind == Bellkeeper && ++bellHits >= InterruptHits)
            || (m.kind == Stoker && fan)) interrupt();
    }
    m.hp -= damage;
    m.reaction = .14;
    if (m.hp > 0) return;
    ++kills;
    ++chain;
    if (chain > longest) longest = chain;
    chainTime = 1.7;
    if (!fromPulse && charge < pulseCost()) ++charge;
    if (!fromPulse && fan) ++fanKills;
    if (siphon && chain % 5 == 0) health = static_cast<int>(min(100, health + siphon * 3));
    if (isBoss(m.kind)) {
        ++bosses;
        if (m.kind == Bellkeeper) awards |= 8;
        bellTimer = 0;
        addPoints(500);
    }
    if (chain >= 20) awards |= 16;
    addPoints((m.kind == Conductor ? 180 : m.kind == Runner ? 110 : 80) +
              10 * static_cast<int>(min(10, chain - 1)));
    m.kind = -m.kind; // short, non-interactive fade before reusing the slot
    m.reaction = .32;
    --alive;
    if (kills >= 100) awards |= 2;
}

// A ray rewards precision. A fan reaches the nearest three silhouettes
// in a wider arc but can't crit and needs twice as long to recharge.
void shoot() {
    Zombie* targets[3] = {nullptr, nullptr, nullptr};
    bool critical = false;
    for (auto& m : mob) {
        if (m.kind <= 0) continue;
        const double scale = sizeOf(m.kind);
        const double dx = (playerX + (aimX - .5) * horizontal * m.z - m.x) / scale;
        const double y = (Eye + (Horizon - aimY) * vertical * m.z) / scale;
        const double pad = min(.31, .014 * m.z * horizontal);
        const double spread = fan ? .11 * m.z * vertical / scale : 0;
        if (y < -pad || y > 2.35 + pad || __builtin_fabs(dx) > .54 + pad + spread) continue;
        Zombie* candidate = &m;
        for (int i = 0; i < (fan ? 3 : 1); ++i) {
            if (targets[i] && targets[i]->z <= candidate->z) continue;
            Zombie* displaced = targets[i];
            targets[i] = candidate;
            if (!fan) critical = y >= 1.53 && __builtin_fabs(dx) <= .42 + pad;
            if (!displaced) break;
            candidate = displaced;
        }
    }
    nextShot = (.205 - .018 * haste) * (fan ? 2 : 1);
    shotFlash = .085;
    spark = !targets[0] ? 0 : critical ? .17 : .1;
    for (auto target : targets)
        if (target) hit(*target, (2 + power) * (critical ? 2 : 1), false);
}

// Nudge overlapping shoulders apart, without moving a zombie across
// the player's aim in a single frame. The front line keeps closing in.
void spread(double dt) {
    for (int i = 0; i < Capacity; ++i) {
        auto& a = mob[i];
        if (a.kind <= 0) continue;
        for (int j = 0; j < i; ++j) {
            auto& b = mob[j];
            if (b.kind <= 0 || __builtin_fabs(a.z - b.z) > 1.1) continue;
            const double dx = a.x - b.x;
            const double gap = .54 * (sizeOf(a.kind) + sizeOf(b.kind)) - __builtin_fabs(dx);
            if (gap <= 0) continue;
            const double push = min(.45 * gap, dt * 1.3) * (dx < 0 ? -1 : 1);
            if (!isBoss(a.kind)) a.x = clamp(a.x + push, -4.8, 4.8);
            if (!isBoss(b.kind)) b.x = clamp(b.x - push, -4.8, 4.8);
        }
    }
}
}

extern "C" {
void init(unsigned seed, int kit) {
    reset(seed);
    zone = Redrock;
    for (auto& m : mob) m.kind = 0;
    clockTime = chainTime = 0;
    started = choosing = fan = false;
    stasis = kit == 1;
    siphon = kit == 2;
    capacitor = bosses = stops = fanKills = 0;
    waveNumber = kills = longest = alive = charge = power = haste = 0;
    health = 100;
    aimX = .5;
    aimY = .43;
    horizontal = 1.8;
    vertical = 1;
    beginWave();
}
void viewport(double aspect) {
    vertical = max(1, 1.32 / aspect);
    horizontal = vertical * aspect;
}
double viewHeight() { return vertical; }
double horizon() { return Horizon; }
double eye() { return Eye; }
double position() { return playerX; }
double time() { return clockTime; }
double cursorX() { return aimX; }
double cursorY() { return aimY; }
int count() { return Capacity; }
int kind(int i) { return mob[i].kind; }
double x(int i) { return mob[i].x; }
double depth(int i) { return mob[i].z; }
double scale(int i) { return sizeOf(__builtin_abs(mob[i].kind)); }
double reaction(int i) { return mob[i].reaction; }
int wave() { return waveNumber; }
int district() { return zone; }
int atJunction() { return junction; }
int nextDistrict(int choice) { return destination(waveNumber / 3, choice); }
int districtBoss(int district) { return guardian(district); }
int dodgeDirection() {
    if (mob[0].kind != Switchjack || !bellTimer || __builtin_fabs(playerX - markedX) >= 1.25) return 0;
    return markedX >= 0 ? -1 : 1;
}
void dodge() {
    if (!outcome && dodgeDirection()) playerX = dodgeDirection() * 1.65;
}
void route(int choice) {
    if (!junction || (choice != 1 && choice != 2)) return;
    zone = nextDistrict(choice);
    if (choice == 1) health = static_cast<int>(min(100, health + 15));
    else charge = pulseCost();
    beginWave();
}
int bossHp() { return bossLife(); }
int bossHealthMax() { return bossMax; }
int defeated() { return bosses; }
int interrupts() { return stops; }
int firstCounter() { return waveStops == 1; }
double warning() { return bellTimer; }
int hitsNeeded() { return InterruptHits - bellHits; }
double silence() { return silenced; }
int wide() { return fan; }
int swept() { return fanKills; }
void swap() { if (!choosing && !outcome) fan = !fan; }
int required() { return pulseCost(); }
double freeze() { return frozen; }
int left() { return pending + alive; }
int hp() { return health; }
int down() { return kills; }
int combo() { return chain; }
int best() { return longest; }
int energy() { return charge; }
int playing() { return started; }
int shop() { return choosing; }
int strength() { return power; }
int speed() { return haste; }
double damage() { return hurt; }
double pulse() { return pulseTime; }
double impact() { return spark; }
double flash() { return shotFlash; }

void aim(double u, double v) {
    if (choosing || outcome) return;
    aimX = clamp(u, 0, 1);
    aimY = clamp(v, 0, 1);
}
void trigger(int pressed) {
    held = pressed && !choosing && !outcome;
    if (held) started = tapped = true;
}
void burst() {
    if (charge < pulseCost() || choosing || outcome) return;
    charge = 0;
    pulseTime = .44;
    frozen = stasis * .9;
    for (auto& m : mob) {
        if (m.kind <= 0) continue;
        if (!isBoss(m.kind)) m.recoil = 2.4;
        hit(m, 5 + power, true);
    }
}
int rank(int perk) {
    switch (perk) {
    case 1: return power;
    case 2: return haste;
    case 4: return siphon;
    case 5: return stasis;
    case 6: return capacitor;
    default: return 0;
    }
}
int limit(int perk) { return perk == 1 ? 5 : perk == 2 ? 6 : 3; }
int special() {
    for (int i = 0; i < 3; ++i) {
        int perk = 4 + (waveNumber - 1 + i) % 3;
        if (rank(perk) < limit(perk)) return perk;
    }
    return 0;
}
void upgrade(int choice) {
    if (!choosing || junction || outcome) return;
    if (choice < 1 || choice > 4) return;
    const int perk = choice == 4 ? special() : choice;
    if (!perk || rank(perk) >= limit(perk)) return;
    if (perk == 1) ++power;
    if (perk == 2) ++haste;
    if (perk == 3) {
        health = static_cast<int>(min(100, health + 35));
        charge = pulseCost();
    }
    if (perk == 4) ++siphon;
    if (perk == 5) ++stasis;
    if (perk == 6) {
        ++capacitor;
        if (charge > pulseCost()) charge = pulseCost();
    }
    if (waveNumber % 3 == 0) junction = true;
    else beginWave();
}

void tick(double dt, int strafe, int dx, int dy) {
    if (!(dt > 0 && dt <= .1) || outcome || choosing) return;
    aim(aimX + dx * dt * .58, aimY + dy * dt * .58);
    if (!started) return;
    const double advance = frozen > 0 ? 0 : dt;
    frozen = max(0, frozen - dt);
    clockTime += advance;
    playerX = clamp(playerX + strafe * dt * 3.1, -2, 2);
    nextShot = max(0, nextShot - dt);
    shotFlash = max(0, shotFlash - dt);
    silenced = max(0, silenced - dt);
    hurt = max(0, hurt - dt);
    immunity = max(0, immunity - dt);
    spark = max(0, spark - dt);
    pulseTime = max(0, pulseTime - dt);
    chainTime -= dt;
    if (chainTime <= 0) chain = 0;
    spawnDelay -= advance;
    if (pending && spawnDelay <= 0 && alive < Capacity) {
        spawn(15 + roll(4), (roll(101) - 50) * .095);
        spawnDelay = max(.105, .69 - .059 * waveNumber);
    }
    if ((held || tapped) && nextShot <= 0) {
        shoot();
        tapped = false;
    }
    updateGuardian(advance);
    if (outcome) return;
    spread(advance);
    for (auto& m : mob) {
        if (!m.kind) continue;
        m.reaction = max(0, m.reaction - dt);
        if (m.kind < 0) {
            if (!m.reaction) m.kind = 0;
            continue;
        }
        const double step = m.speed * advance;
        if (isBoss(m.kind)) {
            m.z = max(6.5, m.z - step);
            continue;
        }
        if (m.recoil > 0) {
            const double back = min(m.recoil, 9 * dt);
            m.z += back;
            m.recoil -= back;
            continue;
        }
        m.z -= step;
        m.x += (playerX + m.flank - m.x) * min(1, step / max(.8, m.z - 1.7));
        if (m.z <= Reach) {
            if (immunity <= 0 && __builtin_fabs(m.x - playerX) <= 1.38) {
                takeDamage(m.kind == Conductor ? 26 : m.kind == Runner ? 13 : 18);
                if (outcome) return;
            }
            m.recoil = 2.3;
            m.reaction = .14;
        }
    }
    if (!pending && !alive) {
        choosing = true;
        for (auto& m : mob) m.kind = 0;
        addPoints(250 + 25 * waveNumber);
        awards |= 1;
        if (waveNumber >= 5) awards |= 4;
    }
}
}
