namespace NexusOms;

public static class UiDemoSeed
{
    public static void Initialize(Store db) => db.Write(s =>
    {
        const string marker = "ui-demo-v1";
        if (s.Events.Any(x => x.Type == "DemoDataSeeded" && x.AggregateId == marker)) return false;
        Domain.Require(!s.Settings.Frozen, "Unfreeze local settings before enabling UI demo.", 409);
        var now = DateTimeOffset.UtcNow;
        string Stamp(DateTimeOffset at) => at.ToString("yyyy-MM-ddTHH:mm:ss.fffZ");
        var stamp = Stamp(now);
        var start = Stamp(now.AddDays(-30));
        var end = Stamp(now.AddDays(1));
        var shops = new[] {
            new Shop("SHOP-UI-DEMO", "UI Demo - TikTok", "TIKTOK", "LE-UI-DEMO", "WH-UI-DEMO"),
            new Shop("SHOP-UI-SHOPEE", "UI Demo - Shopee", "SHOPEE", "LE-UI-DEMO", "WH-UI-DEMO"),
            new Shop("SHOP-UI-D2C", "UI Demo - Website", "WEBSITE", "LE-UI-DEMO", "WH-UI-DEMO") };
        foreach (var shop in shops.Reverse()) if (!s.Shops.Any(x => x.Id == shop.Id)) s.Shops.Insert(0, shop);
        for (var i = 0; i < s.Users.Count; i++)
        {
            var u = s.Users[i];
            // Only the built-in local accounts receive the isolated demo shops.
            if (new[] { "admin", "ops", "ops2", "checker", "viewer" }.Contains(u.Id))
                s.Users[i] = u with { ShopIds = u.ShopIds.Concat(shops.Select(x => x.Id)).Distinct().ToArray() };
        }
        var admin = s.Users.Single(x => x.Id == "admin");
        (string Sku, string Name, long Price, long Cost)[] catalog =
        [
        ("DEMO-EAR-001", "Tai nghe Nexus Air", 349000L, 199000L),
        ("DEMO-HOM-014", "Den ban Lumi", 459000L, 260000L),
        ("DEMO-CBL-008", "Cap USB-C 1m", 99000L, 45000L),
        ("DEMO-SPK-004", "Loa Bluetooth S400", 699000L, 390000L),
        ("DEMO-KBD-005", "Ban phim Compact", 890000L, 510000L),
        ("DEMO-MSE-006", "Chuot Wireless", 249000L, 130000L),
        ("DEMO-HUB-007", "Hub USB-C 6 cong", 549000L, 300000L),
        ("DEMO-PWB-009", "Pin du phong 10000", 399000L, 220000L),
        ("DEMO-CAM-010", "Webcam Full HD", 599000L, 340000L),
        ("DEMO-STD-011", "Gia do laptop", 299000L, 160000L),
        ("DEMO-CHR-012", "Sac nhanh 30W", 329000L, 180000L),
        ("DEMO-BAG-013", "Tui chong soc laptop", 199000L, 90000L),
        ];
        Batch Import(Shop shop, string kind, List<IEnumerable<object?>> rows, string suffix = "")
        {
            var header = Imports.Template(kind).Trim().Split(',');
            rows.Insert(0, header);
            var csv = Csv.Encode(rows);
            var batch = Imports.Preview(s, admin, shop, new ImportRequest(kind, csv, marker + suffix + "-" + kind + ".csv", start, end));
            return Imports.Commit(s, admin, shop, batch);
        }
        Import(shops[0], "sku", catalog.Select(x => (IEnumerable<object?>)new object[] { "LE-UI-DEMO", x.Sku, x.Name, "EA", "false" }).ToList());
        Import(shops[0], "opening_stock", catalog.Select((x, i) => (IEnumerable<object?>)new object[] { "LE-UI-DEMO", "WH-UI-DEMO", $"DEMO-{i % 6 + 1:00}", x.Sku, i == 11 ? 0 : 1000, 0, 0, 2, stamp }).ToList());
        for (var shopIndex = 0; shopIndex < shops.Length; shopIndex++)
        {
            var shop = shops[shopIndex];
            Import(shop, "mapping", catalog.Select((x, i) => (IEnumerable<object?>)new object[] { shop.LegalEntityId, shop.Channel, shop.Id, "DEMO-LIST-" + i, x.Sku, x.Sku, 1, start }).ToList());
            var rows = new List<IEnumerable<object?>>();
            for (var i = 0; i < 10; i++)
            {
                var state = i == 0 ? new[] { "ON_HOLD", "UNPAID", "AWAITING_PAYMENT" }[shopIndex] : i == 1 ? "CANCELLED" : new[] { "AWAITING_SHIPMENT", "READY_TO_SHIP", "PLACED" }[shopIndex];
                var skuIndex = i == 9 ? 11 : i;
                var orderAt = Stamp(now.AddDays(-i - shopIndex * 3).AddMinutes(-5));
                for (var line = 0; line < (i % 2 == 0 ? 1 : 2); line++)
                {
                    var index = line == 0 ? skuIndex : (skuIndex + 1) % 12;
                    var sku = catalog[index];
                    rows.Add(new object[] { shop.LegalEntityId, shop.Channel, shop.Id, $"DEMO-SO-{shopIndex * 10 + i + 1:000}", $"DEMO-LINE-{shopIndex * 10 + i + 1:000}-{line + 1}", 1, state, "DEMO-LIST-" + index, sku.Sku, 1, sku.Price, "VND", orderAt });
                }
            }
            var batch = Import(shop, "orders", rows);
            var imported = s.Orders.Where(x => x.BatchId == batch.Id).ToArray();
            foreach (var o in imported)
            {
                var index = int.Parse(o.SourceOrderId[^3..]) - 1 - shopIndex * 10;
                void Act(string action) => Domain.OrderAction(s, admin, shop, o,
                    new ActionRequest(marker + "-" + o.SourceOrderId + "-" + action, o.Version, action, Evidence: "UI DEMO - simulated warehouse/payment evidence", OccurredAt: stamp));
                if (index < 3) continue;
                Act("RESERVE");
                if (index == 3 || index == 9) continue;
                Act("RELEASE_FULFILLMENT");
                if (index == 4) continue;
                Act("PACKED");
                if (index == 5) continue;
                Act("HANDED_OVER");
                if (index == 6) continue;
                if (index == 7) Act("DELIVERED");
                else
                {
                    Act("DELIVERY_FAILED"); Act("RETURN_RECEIVED"); Act("QC_PASSED"); Act("PUT_AWAY");
                }
            }
            var sample = new List<IEnumerable<object?>> { new object[] { shop.LegalEntityId, shop.Channel, shop.Id, "DEMO-UNKNOWN-" + shopIndex, "DEMO-UNKNOWN-LINE", 1, "UNKNOWN_DEMO_STATUS", "DEMO-LIST-0", catalog[0].Sku, 1, 349000, "VND", stamp } };
            Import(shop, "orders", sample, "-unknown");
        }
        Domain.Require(s.Orders.Count(x => shops.Any(shop => shop.Id == x.ShopId) && x.SourceOrderId.StartsWith("DEMO-SO-")) == 30, "UI demo import did not create all 30 orders.");
        foreach (var stock in s.Stocks.Where(x => x.WarehouseId == "WH-UI-DEMO"))
        {
            var reserved = s.Orders.Where(x => shops.Any(shop => shop.Id == x.ShopId) && x.ReservationState == "Active").SelectMany(x => x.Lines).Where(x => x.SkuId == stock.SkuId).Sum(x => x.Qty);
            Domain.Require(stock.Reserved == reserved && stock.SellablePhysical >= stock.Reserved, "UI demo stock reconciliation failed.");
        }
        Domain.Log(s, shops[0].Id, marker, "DemoDataSeeded", marker, "LocalDemo", "Applied", marker, "30 fictional orders, 45 lines, 3 isolated shops; no external connection");
        return true;
    });
}
