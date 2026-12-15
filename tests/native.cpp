#include "MarketFight.h"
#include <iostream>
int main()
{
    int h, m, day, tick, result, total = 0;
    std::uint32_t seed, expected;
    while (std::cin >> h >> m >> day >> seed >> tick >> result >> expected)
    {
        Market::Fight f(h, m, day, seed);
        std::uint32_t hash = 0;
        for (;;)
        {
            for (auto &a : f.sides)
            {
                auto mix = [&](int v) { hash = hash * 31u + v; };
                mix(a.hp < 0 ? 0 : a.hp);
                mix(a.shield);
                mix(a.burn);
                mix(a.poison);
                for (auto &x : a.cards)
                {
                    mix(x.frozen);
                    mix(x.ammo);
                    mix(x.last);
                }
            }
            if (f.done())
                break;
            f.step();
        }
        if (hash != expected || f.tick != tick || f.result() != result)
        {
            std::cerr << "Mismatch hero " << h << " monster " << m << " day " << day << " tick " << f.tick << " vs "
                      << tick << "\n";
            return 1;
        }
        ++total;
    }
    std::cout << total << " native duels verified\n";
    return total == 450 ? 0 : 1;
}
