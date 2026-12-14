#pragma once

// District indices match districts.ts. The cart ends after two forks;
// Depot can return to Redrock and start another circuit.
namespace {
enum District { Redrock, Hollow, Works, Saltwind, Ember };
int destination(int fork, int choice) {
    if (choice == 2) return fork % 2 ? Saltwind : Ember;
    return fork % 3;
}
}
