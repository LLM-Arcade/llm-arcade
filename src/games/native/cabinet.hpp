#pragma once

// One WebAssembly instance per run. The only boundary is numbers: no DOM
// callbacks, heap ownership or pointers shared with the host.
namespace {
unsigned randomState;
int points, outcome, awards;

int roll(int count) {
    randomState ^= randomState << 13;
    randomState ^= randomState >> 17;
    randomState ^= randomState << 5;
    return static_cast<int>(randomState % count);
}

void reset(unsigned seed) {
    randomState = seed ? seed : 1;
    points = outcome = awards = 0;
}
}

extern "C" {
int score() { return points; }
int result() { return outcome; } // -1 lost, 0 playing, 1 won
int medals() { return awards; }  // persistent bitset in manifest order
}
