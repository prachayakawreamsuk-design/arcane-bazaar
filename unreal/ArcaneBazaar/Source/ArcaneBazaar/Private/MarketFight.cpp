#include "MarketFight.h"
#include <algorithm>
#include <cmath>
#include <utility>
namespace Market
{
#include "MarketData.inl"
const char *label(int id)
{
    return Labels[id];
}
const char *nameOf(int i)
{
    return Roster[i].name;
}
const char *heroName(int i)
{
    return Starters[i].name;
}
static const Spec &spec(const Unit &x)
{
    return Catalog[x.id * 5 + x.tier];
}
static bool adjacent(const Unit &x, const Unit &y)
{
    return x.pos + x.size == y.pos || y.pos + y.size == x.pos;
}
static void hurt(Side &b, int amount, int pure = 0)
{
    const int blocked = std::min(b.shield, amount);
    b.shield -= blocked;
    b.hp -= amount - blocked + pure;
}
static void equip(Side &a, const Loadout &data, int hero, int hp, int gold, int tier)
{
    a.name = data.name;
    a.hero = hero;
    a.mask = data.mask;
    a.hp = a.maximum = hp;
    a.gold = std::min(30, gold);
    a.shield = a.has(0) ? 65 : 0;
    for (int id : data.ids)
    {
        const auto &s = Catalog[id * 5 + tier];
        const bool edge = a.cards.empty() || a.cards.size() + 1 == data.ids.size();
        a.cards.push_back({id, tier, a.slots, s.size, s.cd, 100 + (hero == 2 ? 12 : 0) + (edge && a.has(5) ? 18 : 0),
                           a.has(8) ? s.cd / 4.0 : 0, int(s.ammo)});
        a.slots += s.size;
        a.spells += s.magic;
        a.pets += s.companion;
        a.tech += s.technology;
        a.shield += int(s.start);
        a.regen += int(s.regen);
        a.thorns += int(s.thorns);
    }
}
Fight::Fight(int hero, int monster, int day, std::uint32_t runSeed)
{
    const int rank = monster / 10;
    const int base[] = {115, 195, 290}, growth[] = {39, 58, 80};
    seed = runSeed ^ (std::uint32_t(day * 100 + monster + 100) * 99571u);
    initiative = seed & 1;
    equip(sides[0], Starters[hero], hero, 300, 10, 0);
    equip(sides[1], Roster[monster], -1, base[rank] + (day - 1) * growth[rank], 10 + day, std::min(4, (day - 1) / 3));
}
double Fight::random()
{
    seed = seed * 1664525u + 1013904223u;
    return seed / 4294967296.0;
}
void Fight::cast(int i, Unit &x)
{
    Side &a = sides[i];
    Side &b = sides[1 - i];
    const Spec &s = spec(x);
    x.last = tick;
    if (s.ammo && !x.ammo)
    {
        x.ammo = int(s.ammo);
        return;
    }
    if (s.ammo)
        --x.ammo;
    const bool combo = s.magic && ++a.magic % 3 == 0 && a.hero == 1;
    int neighbors = 0;
    bool chilled = false;
    for (auto &y : a.cards)
        neighbors += adjacent(x, y);
    for (auto &y : b.cards)
        chilled |= y.frozen > 0;
    double raw = s.hit + s.tech * x.count + s.edge * neighbors + s.arc * a.spells + s.wealth * a.gold +
                 s.bash * a.shield / 100 + s.pack * a.pets + s.venom * b.poison + s.blaze * b.burn + s.echo * x.used +
                 (combo ? (a.has(7) ? 57 : 22) : 0) + (2 * a.hp < a.maximum ? s.rage : 0) + (chilled ? s.chill : 0);
    if (s.weapon && a.has(6))
        raw *= 1.3;
    raw *= 1 + s.chain * 0.5;
    x.count = 0;
    ++x.used;
    const bool critical =
        raw > 0 && random() * 100 < ((s.weapon && a.hero == 0 ? 17 : 0) + s.crit + (a.has(2) ? 12 : 0));
    const int hit = int(std::round(raw * (critical ? 2 : 1)));
    double mult = a.has(3) ? 1.25 : 1;
    int heal = int(std::round((s.heal + s.aid * a.slots + hit * s.leech / 100) * mult));
    int guard = int(std::round((s.guard + s.ward * a.slots + s.forge * a.tech + s.coin * a.gold) * mult));
    b.shield = std::max(0, b.shield - int(s.dispel));
    a.hp -= int(s.drain);
    b.burn += int(s.fire) * (a.has(10) ? 2 : 1);
    if (s.toxin)
        b.poison += int(s.toxin) + int(a.has(11));
    a.poison = std::max(0, a.poison - int(s.clean));
    a.burn = std::max(0, a.burn - int(s.clean));
    auto pick = [this](Side &team, Unit *exclude) -> Unit * {
        Unit *active[10];
        int n = 0;
        for (auto &y : team.cards)
            if (y.cd && &y != exclude && (exclude || !y.frozen))
                active[n++] = &y;
        int k = int(random() * n);
        return n ? active[k] : nullptr;
    };
    if (s.slow || s.ice)
        if (auto *target = pick(b, nullptr))
        {
            target->frozen = std::min(60, int(std::round(s.ice * 20)));
            target->bar = std::max(0., target->bar - s.slow * 2000);
        }
    hurt(b, hit, int(s.pierce));
    a.hp = std::min(a.maximum, a.hp + heal);
    a.shield += guard;
    if (hit)
        hurt(a, b.thorns);
    auto *lucky = s.rush ? pick(a, &x) : nullptr;
    for (auto &y : a.cards)
        if (&y != &x && y.cd)
        {
            const auto &t = spec(y);
            if (t.ammo)
                y.ammo = std::min(int(t.ammo), y.ammo + int(s.reload));
            if (!y.frozen)
                y.bar += 2000 * ((adjacent(x, y) ? s.charge : 0) + (t.magic ? s.swift : 0) + (t.weapon ? s.boost : 0) +
                                 (lucky == &y ? s.rush : 0));
        }
    for (auto &y : a.cards)
        if (adjacent(x, y))
        {
            const auto &t = spec(y);
            if (t.tech && s.technology)
                ++y.count;
            if (t.spark || (t.battery && s.magic && ++y.count % 3 == 0))
            {
                y.last = tick;
                a.hp -= int(t.drain);
                hurt(b, int(t.spark ? t.spark : t.battery));
            }
        }
}
void Fight::step()
{
    if (done())
        return;
    ++tick;
    // Lock both sides before casts. Only seed parity at battle start determines priority.
    std::pair<int, Unit *> ready[20];
    int n = 0;
    for (int k = 0; k < 2; ++k)
    {
        int i = (tick + k + initiative) % 2;
        for (auto &x : sides[i].cards)
        {
            if (!x.cd)
                continue;
            if (x.frozen)
            {
                --x.frozen;
                continue;
            }
            x.bar = std::min(double(x.cd), x.bar + x.rate);
            if (x.bar >= x.cd && tick - x.last >= 10)
            {
                x.bar = 0;
                ready[n++] = {i, &x};
            }
        }
    }
    for (int k = 0; k < n; ++k)
        cast(ready[k].first, *ready[k].second);
    for (auto &a : sides)
    {
        if (tick % 20 == 0)
        {
            hurt(a, a.burn, a.poison);
            a.burn /= 2;
            a.hp = std::min(a.maximum, a.hp + a.regen);
            if (tick >= 1200)
                a.hp -= 10 + (tick / 20 - 60) * 5;
        }
        if (a.hp <= 0 && !a.revived)
            for (auto &x : a.cards)
                if (spec(x).revive)
                {
                    a.revived = true;
                    a.hp = int(std::ceil(a.maximum * spec(x).revive / 100));
                    break;
                }
        if (!a.low && a.hp < a.maximum * 0.3 && a.has(9))
        {
            a.low = true;
            a.shield += 90;
        }
    }
}
} // namespace Market
