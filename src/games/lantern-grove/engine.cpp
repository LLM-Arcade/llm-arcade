#include "../native/cabinet.hpp"

namespace {
// N E S W, clockwise. A board starts as a spanning tree: no islands,
// a unique path to each lantern, and a known solution before scrambling.
constexpr int Levels = 10, MaxSide = 5, Capacity = MaxSide * MaxSide;
int branches[Capacity], lit[Capacity], grove, turnsLeft, par, connected;
int width, count;
bool complete;

int spareTurns() { return 6 - (grove - 1) / 2; }

int neighbor(int at, int side) {
    if ((side == 1 && at % width == width - 1) || (side == 3 && at % width == 0)) return -1;
    const int delta[] = {-width, 1, width, -1};
    const int next = at + delta[side];
    return next >= 0 && next < count ? next : -1;
}
int rotate(int mask) { return ((mask << 1) | (mask >> 3)) & 15; }

void illuminate(int at) {
    lit[at] = 1;
    ++connected;
    for (int side = 0; side < 4; ++side) {
        if (!(branches[at] & (1 << side))) continue;
        const int next = neighbor(at, side);
        if (next >= 0 && !lit[next] && (branches[next] & (1 << (side ^ 2)))) illuminate(next);
    }
}

void measure() {
    for (auto& light : lit) light = 0;
    connected = 0;
    illuminate(0);
}

void grow() {
    width = grove <= 5 ? 4 : MaxSide;
    count = width * width;
    for (auto& mask : branches) mask = 0;
    // Attach each new tile to a random edge of the existing tree.
    int tree[Capacity];
    tree[0] = 0;
    for (int n = 1; n < count; ++n) {
        int at = 0, side = 0, next = -1, options = 0;
        for (int j = 0; j < n; ++j) {
            for (int d = 0; d < 4; ++d) {
                const int to = neighbor(tree[j], d);
                if (to >= 0 && !branches[to] && roll(++options) == 0) {
                    at = tree[j];
                    side = d;
                    next = to;
                }
            }
        }
        branches[at] |= 1 << side;
        branches[next] = 1 << (side ^ 2);
        tree[n] = next;
    }

    // Scramble distinct non-symmetric tiles. In grove one each takes
    // exactly one clockwise turn. Straight pieces only have two states.
    int candidates = 0;
    for (int i = 1; i < count; ++i)
        if (branches[i] != 15) tree[candidates++] = i;
    par = 0;
    for (int i = 0; i < grove * 2 + 1 && candidates; ++i) {
        const int slot = roll(candidates);
        int& mask = branches[tree[slot]];
        tree[slot] = tree[--candidates];
        const int steps = grove == 1 || mask == 5 || mask == 10 ? 1 : 1 + roll(3);
        for (int j = steps; j < 4; ++j) mask = rotate(mask);
        par += steps;
    }
    turnsLeft = par + spareTurns();
    complete = false;
    measure();
}
}

extern "C" {
void init(unsigned seed) {
    reset(seed);
    grove = 1;
    grow();
}
int level() { return grove; }
int levels() { return Levels; }
int side() { return width; }
int remaining() { return turnsLeft; }
int lights() { return connected; }
int cleared() { return complete; }
int mask(int i) { return i >= 0 && i < count ? branches[i] : 0; }
int powered(int i) { return i >= 0 && i < count ? lit[i] : 0; }
void advance() {
    if (!outcome && complete) {
        ++grove;
        grow();
    }
}
void turn(int i) {
    if (outcome || complete || i < 1 || i >= count || branches[i] == 15) return;
    branches[i] = rotate(branches[i]);
    --turnsLeft;
    measure();
    if (connected == count) {
        complete = true;
        points += 500 + 50 * (turnsLeft < spareTurns() ? turnsLeft : spareTurns());
        awards |= 1;
        if (turnsLeft >= spareTurns()) awards |= 2;
        if (grove == Levels) {
            outcome = 1;
            awards |= 4;
        }
    } else if (!turnsLeft) {
        points += 10 * (connected - 1);
        outcome = -1;
    }
}
}
