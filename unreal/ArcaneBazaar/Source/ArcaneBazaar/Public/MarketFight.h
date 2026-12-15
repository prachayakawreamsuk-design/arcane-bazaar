#pragma once
#include <cstdint>
#include <vector>
namespace Market
{
struct Unit
{
    int id, tier, pos, size, cd, rate;
    double bar;
    int ammo, frozen = 0, last = -100, used = 0, count = 0;
};
struct Side
{
    std::vector<Unit> cards;
    const char *name = "";
    int hero = 0, mask = 0, hp = 0, maximum = 0, gold = 0, shield = 0, burn = 0, poison = 0, spells = 0, pets = 0,
        tech = 0, slots = 0, regen = 0, thorns = 0, magic = 0;
    bool low = false, revived = false;
    bool has(int n) const
    {
        return mask & (1 << n);
    }
};
const char *label(int id);
const char *nameOf(int index);
const char *heroName(int index);
class Fight
{
    std::uint32_t seed;
    int initiative;
    double random();
    void cast(int side, Unit &x);

  public:
    Side sides[2];
    int tick = 0;
    Fight(int hero, int monster, int day, std::uint32_t runSeed);
    bool done() const
    {
        return tick >= 2400 || sides[0].hp <= 0 || sides[1].hp <= 0;
    }
    int result() const
    {
        return int(sides[0].hp > 0) - int(sides[1].hp > 0);
    }
    void step();
};
} // namespace Market
