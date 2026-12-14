#include "../native/cabinet.hpp"

namespace {
constexpr int Legs = 10, Spacing = 250, PlaneX = 180;
enum Item { Empty, Letter, Storm, Post };
struct Gate { Item lane[3]; };
// Three pickups, then a choice between banking the load and keeping it
// for a bigger delivery. The last post is the finish line.
Gate route[Legs * 4];
int target, bag, hearts, delivered, passed, feedback;
double distance, altitude;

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
            awards |= 1;
            if (bag == 6) awards |= 2;
            bag = 0;
        }
        break;
    case Empty: break;
    }
    if (++passed == Legs * 4 && hearts) {
        outcome = 1;
        awards |= 4;
        points += 250 * hearts;
    }
}
}

extern "C" {
void init(unsigned seed) {
    reset(seed);
    altitude = target = 1;
    bag = delivered = passed = feedback = 0;
    hearts = 3;
    distance = -460;
    int last = 1;
    for (int i = 0; i < Legs * 4; ++i) {
        Gate& gate = route[i];
        for (auto& lane : gate.lane) lane = Empty;
        if (i) last = (last + 1 + roll(2)) % 3;
        const bool post = i % 4 == 3;
        gate.lane[last] = post ? Post : Letter;
        if (i > 0) {
            const int hazard = (last + 1 + roll(2)) % 3;
            gate.lane[hazard] = Storm;
            if (!post && i >= 12 && roll(3) == 0) gate.lane[3 - last - hazard] = Storm;
        }
    }
}

// The target lane changes immediately. Crossings resolve at the plane's
// actual altitude, so flying through two lanes takes twice as long.
double height() { return altitude; }
int lane() { return target; }
void steer(int next) {
    if (!outcome && next >= 0 && next <= 2) target = next;
}
int cargo() { return bag; }
int lives() { return hearts; }
int mail() { return delivered; }
int gates() { return passed; }
int notice() { return feedback; }
double x(int i) { return PlaneX + i * Spacing - distance; }
int item(int i, int row) {
    return (i >= 0 && i < Legs * 4 && row >= 0 && row < 3) ? route[i].lane[row] : Empty;
}

void tick(double seconds) {
    if (outcome || !(seconds > 0 && seconds <= 0.1)) return;
    const double step = 7.5 * seconds;
    if (altitude + step < target) altitude += step;
    else if (altitude - step > target) altitude -= step;
    else altitude = target;
    distance += (210 + 5 * passed) * seconds;
    if (distance >= passed * Spacing) pass(route[passed]);
}
}
