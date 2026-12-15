#include "../native/cabinet.hpp"
#include "../rail-yard/route.hpp"

namespace {
constexpr int Section = 20, Gap = 20;
// Each level has its own jump rhythm. Leave at least three rows between
// jumps, even at full Express speed, so the cart can land and jump again.
constexpr int SealSpacing[] = {9, 8, 7, 6, 5, 6, 5, 4, 5, 4};
constexpr int Levels = sizeof(SealSpacing) / sizeof(SealSpacing[0]), Rows = Levels * Section;
constexpr double LaneWidth = 2.8, Gravity = 17;
enum Item { Clear, Ticket, Barrier, Freight };
int track[Rows][3], stamps[Rows];
int target, passed, tickets, hull, streak, jumps, zone, sealValue, stage, totalSeals;
int seals, expressLegs, legTickets, legSeals, lastGain, shieldSaves, cleanLegs;
double distance, positionX, altitude, lift, feedback, banner;
bool started, station, express, shield, clean, blocked;

double speed() {
    // Build speed within each stage, with a short respite after the fork.
    return (13 + 1.32 * stage + .14 * (passed % Section)) * (express ? 1.18 : 1);
}

double approach(double current, double goal, double step) {
    if (current + step < goal) return current + step;
    if (current - step > goal) return current - step;
    return goal;
}
}

extern "C" {
void init(unsigned seed, int kit) {
    reset(seed);
    zone = Redrock;
    sealValue = kit == 2 ? 275 : 175;
    target = 1;
    stage = totalSeals = passed = streak = tickets = jumps = 0;
    seals = expressLegs = legTickets = legSeals = lastGain = shieldSaves = cleanLegs = 0;
    distance = positionX = altitude = lift = feedback = banner = 0;
    hull = 3;
    started = station = express = blocked = false;
    shield = kit == 1;
    clean = true;
    // A ticket or airborne seal always lies on a path that moves at
    // most one track per row, even on the faster express route.
    int safe = 1;
    for (int i = 0; i < Rows; ++i) {
        const int level = i / Section;
        if (i > 0 && (level == 0 || roll(4))) safe = safe == 1 ? roll(2) * 2 : 1;
        stamps[i] = (i % Section + 1) % SealSpacing[level] == 0 ? safe : -1;
        if (stamps[i] >= 0) ++totalSeals;
        for (int lane = 0; lane < 3; ++lane) {
            if (stamps[i] >= 0) track[i][lane] = Barrier;
            else if (lane == safe) track[i][lane] = Ticket;
            else if (!i || (i < 14 && roll(3) == 0)) track[i][lane] = Clear;
            else track[i][lane] = roll(3) ? Freight : Barrier;
        }
    }
}
double travelled() { return distance; }
double x() { return positionX; }
double height() { return altitude; }
double feedbackTime() { return feedback; }
double laneWidth() { return LaneWidth; }
int lane() { return target; }
int row() { return passed; }
int rows() { return Rows; }
int total() { return Gap * Rows; }
int level() { return stage + 1; }
int levels() { return Levels; }
int sealCount() { return totalSeals; }
int collected() { return tickets; }
int lives() { return hull; }
int chain() { return streak; }
int cleared() { return jumps; }
int playing() { return started; }
int district() { return zone; }
int nextDistrict(int choice) { return destination(passed / Section, choice); }
int sealPoints() { return sealValue; }
int atStation() { return station; }
int fast() { return express; }
int protectedCart() { return shield; }
int saves() { return shieldSaves; }
int absorbed() { return blocked; }
int expressCount() { return expressLegs; }
int cleanCount() { return cleanLegs; }
int flawless() { return clean; }
int legFares() { return legTickets; }
int legStamps() { return legSeals; }
double arrival() { return banner; }
int sealLane(int i) { return stamps[i]; }
int stamped() { return seals; }
int gain() { return lastGain; }
int item(int i, int lane) { return track[i][lane]; }
double ahead(int i) { return (i + 1) * Gap - distance; }
int hurdleSoon() {
    if (outcome || station || !started || track[passed][target] != Barrier) return 0;
    return ahead(passed) / speed() <= .66;
}
void route(int choice) {
    if (!station || outcome || (choice != 1 && choice != 2)) return;
    zone = nextDistrict(choice);
    ++stage;
    station = false;
    express = choice == 2;
    shield = !express;
    if (express) ++expressLegs;
    banner = 1.8;
    clean = true;
    legTickets = legSeals = 0;
    feedback = altitude = lift = 0;
}

void steer(int lane) {
    if (outcome || station || lane < 0 || lane > 2) return;
    started = true;
    target = lane;
}
void jump() {
    if (outcome || station || lift || altitude) return;
    started = true;
    lift = 7.4;
}
void tick(double dt) {
    if (outcome || station || !started || !(dt > 0 && dt <= .1)) return;
    banner = approach(banner, 0, dt);
    const double goal = (target - 1) * LaneWidth;
    positionX = approach(positionX, goal, dt * 13);
    altitude += lift * dt - Gravity * dt * dt / 2;
    lift -= Gravity * dt;
    if (altitude <= 0) altitude = lift = 0;
    distance += speed() * dt;
    feedback = approach(feedback, 0, dt);
    if (ahead(passed) > 0) return;
    const int lane = positionX < -LaneWidth / 2 ? 0 : positionX > LaneWidth / 2 ? 2 : 1;
    const int row = passed++;
    const int object = track[row][lane];
    const int before = points;
    blocked = false;
    if (object == Ticket) {
        ++tickets;
        ++legTickets;
        ++streak;
        points += (60 + (streak < 10 ? streak : 10) * 10) * (express ? 2 : 1);
        feedback = .28;
        if (tickets >= 10) awards |= 1;
    } else if (object == Barrier && altitude > .72) {
        points += 80;
        feedback = .28;
        if (++jumps >= 5) awards |= 2;
        if (lane == stamps[row]) {
            ++seals;
            ++legSeals;
            points += sealValue;
            if (seals >= 5) awards |= 8;
        }
    } else {
        clean = false;
        if (object == Freight || object == Barrier) {
            feedback = -.4;
            if (shield) {
                shield = false;
                blocked = true;
                ++shieldSaves;
            } else --hull;
        }
        if (!blocked) streak = 0;
        if (!hull) {
            distance = passed * Gap;
            outcome = -1;
            return;
        }
    }
    points += 20;
    if (passed % Section == 0) {
        distance = passed * Gap;
        if (clean) {
            ++cleanLegs;
            points += 200;
        }
        if (passed == Rows) {
            points += hull * 500;
            awards |= 4;
            if (expressLegs == Levels - 1) awards |= 16;
            outcome = 1;
        } else {
            station = true;
        }
    }
    lastGain = points - before;
}
}
