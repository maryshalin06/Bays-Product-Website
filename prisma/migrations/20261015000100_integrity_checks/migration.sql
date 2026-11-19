-- Integrity guards that Prisma's schema language cannot express.
-- Together with conditional UPDATEs in application code these make overselling impossible
-- even if a code path forgets to check stock.
ALTER TABLE "Inventory" ADD CONSTRAINT "Inventory_onHand_nonneg" CHECK ("onHand" >= 0);
ALTER TABLE "Inventory" ADD CONSTRAINT "Inventory_reserved_nonneg" CHECK ("reserved" >= 0);
ALTER TABLE "Inventory" ADD CONSTRAINT "Inventory_reserved_lte_onHand" CHECK ("reserved" <= "onHand");
ALTER TABLE "ProductVariant" ADD CONSTRAINT "ProductVariant_price_nonneg" CHECK ("priceMinor" >= 0);
ALTER TABLE "CartItem" ADD CONSTRAINT "CartItem_quantity_positive" CHECK ("quantity" > 0);
ALTER TABLE "OrderItem" ADD CONSTRAINT "OrderItem_quantity_positive" CHECK ("quantity" > 0);
ALTER TABLE "Review" ADD CONSTRAINT "Review_rating_range" CHECK ("rating" BETWEEN 1 AND 5);
ALTER TABLE "RefillKiosk" ADD CONSTRAINT "RefillKiosk_ml_range" CHECK ("minMl" >= 100 AND "maxMl" <= 5000 AND "minMl" <= "maxMl");
