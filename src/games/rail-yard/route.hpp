#pragma once

// District indices match districts.ts. Local cycles through three stops,
// while Express alternates between the two mountain passes.
namespace {
enum District { Redrock, Hollow, Works, Saltwind, Ember };
int destination(int fork, int choice) {
    if (choice == 2) return fork % 2 ? Saltwind : Ember;
    return fork % 3;
}
}
