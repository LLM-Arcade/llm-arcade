#include "../native/cabinet.hpp"

namespace {
constexpr int Spacing = 250, PlaneX = 180;
struct Flight { int posts, quota, pace, stormChance; };
// Each ring follows three letters. Even a pilot banking at every ring
// can meet the target. Skipping a ring for a full bag pays more.
constexpr Flight Schedule[] = {
    {4, 3, 210, 0},  {4, 4, 235, 10}, {4, 6, 255, 15},
    {6, 6, 270, 20}, {6, 8, 290, 25}, {6, 9, 310, 30},
    {6, 10, 330, 40}, {8, 10, 350, 45}, {8, 12, 375, 55}, {8, 15, 400, 65},
};
constexpr int Levels = sizeof(Schedule) / sizeof(Schedule[0]);
constexpr int maxPosts() {
    int most = 0;
    for (const auto& flight : Schedule) if (flight.posts > most) most = flight.posts;
    return most;
}
enum Item { Empty, Letter, Storm, Post };
struct Gate { Item lane[3]; };
Gate route[maxPosts() * 4];
int target, bag, hearts, delivered, passed, feedback, stage, localMail;
double distance, altitude;
bool flying;

int gateCount() { return Schedule[stage].posts * 4; }

void prepareFlight() {
    flying = false;
    altitude = target = 1;
    bag = localMail = passed = feedback = 0;
    distance = -460;
    int last = 1;
    for (int i = 0; i < gateCount(); ++i) {
        Gate& gate = route[i];
        for (auto& lane : gate.lane) lane = Empty;
        if (i) last = (last + 1 + roll(2)) % 3;
        const bool post = i % 4 == 3;
        gate.lane[last] = post ? Post : Letter;
        if (i > 0) {
            const int hazard = (last + 1 + roll(2)) % 3;
            gate.lane[hazard] = Storm;
            if (!post && roll(100) < Schedule[stage].stormChance) gate.lane[3 - last - hazard] = Storm;
        }
    }
}

void pass(Gate& gate) {
    const int row = static_cast<int>(altitude + 0.5);
    const auto item = gate.lane[row];
    gate.lane[row] = Empty;
    feedback = 0;
    switch (item) {
    case Letter:
        if (bag < 6) ++bag;
        points += 25;
        feedback = 25;
        break;
    case Storm:
        bag = 0;
        feedback = -1;
        if (--hearts == 0) outcome = -1;
        break;
    case Post:
        if (bag) {
            feedback = bag * (100 + 40 * bag);
            points += feedback;
            delivered += bag;
            localMail += bag;
            awards |= 1;
            if (bag == 6) awards |= 2;
            bag = 0;
        }
        break;
    case Empty: break;
    }
    if (++passed == gateCount() && hearts) {
        if (localMail < Schedule[stage].quota) {
            outcome = -1;
        } else if (stage + 1 == Levels) {
            outcome = 1;
            awards |= 4;
            points += 250 * hearts;
        } else {
            ++stage;
            if (hearts < 3) ++hearts;
            prepareFlight();
        }
    }
}
}

extern "C" {
void init(unsigned seed) {
    reset(seed);
    stage = delivered = 0;
    hearts = 3;
    prepareFlight();
}
int level() { return stage + 1; }
int levels() { return Levels; }
int quota() { return Schedule[stage].quota; }
int posts() { return Schedule[stage].posts; }
int banked() { return localMail; }
int playing() { return flying && !outcome; }
void takeOff() { if (!outcome) flying = true; }

// The target lane changes immediately. Crossings resolve at the plane's
// actual altitude, so flying through two lanes takes twice as long.
double height() { return altitude; }
int lane() { return target; }
void steer(int next) {
    if (playing() && next >= 0 && next <= 2) target = next;
}
int cargo() { return bag; }
int lives() { return hearts; }
int mail() { return delivered; }
int gates() { return passed; }
int notice() { return feedback; }
double x(int i) { return PlaneX + i * Spacing - distance; }
int item(int i, int row) {
    return (i >= 0 && i < gateCount() && row >= 0 && row < 3) ? route[i].lane[row] : Empty;
}

void tick(double seconds) {
    if (!playing() || !(seconds > 0 && seconds <= 0.1)) return;
    const double step = 7.5 * seconds;
    if (altitude + step < target) altitude += step;
    else if (altitude - step > target) altitude -= step;
    else altitude = target;
    distance += (Schedule[stage].pace + 2.5 * passed) * seconds;
    if (distance >= passed * Spacing) pass(route[passed]);
}
}
