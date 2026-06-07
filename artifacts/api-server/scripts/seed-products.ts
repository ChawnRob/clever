import { getUncachableStripeClient } from "./stripeClient";

/**
 * Creates the Clever Pro monthly subscription product + price in Stripe.
 * Idempotent: safe to run multiple times.
 *
 * Run with: pnpm --filter @workspace/api-server exec tsx scripts/seed-products.ts
 */
async function createProducts() {
  try {
    const stripe = await getUncachableStripeClient();

    console.log("Creating Clever Pro product and price in Stripe...");

    const existingProducts = await stripe.products.search({
      query: "name:'Clever Pro' AND active:'true'",
    });

    let productId: string;
    if (existingProducts.data.length > 0) {
      productId = existingProducts.data[0].id;
      console.log(`Clever Pro product already exists: ${productId}`);
    } else {
      const product = await stripe.products.create({
        name: "Clever Pro",
        description:
          "Pilotez tous vos outils open-source auto-hébergés depuis un seul tableau de bord.",
      });
      productId = product.id;
      console.log(`Created product: ${product.name} (${product.id})`);
    }

    const existingPrices = await stripe.prices.list({
      product: productId,
      active: true,
      recurring: { interval: "month" },
    });

    if (existingPrices.data.length > 0) {
      console.log(
        `Monthly price already exists: ${existingPrices.data[0].id}. Skipping.`,
      );
    } else {
      const price = await stripe.prices.create({
        product: productId,
        unit_amount: 1900, // €19.00
        currency: "eur",
        recurring: { interval: "month" },
      });
      console.log(`Created monthly price: €19.00/month (${price.id})`);
    }

    console.log("\u2713 Clever Pro is ready in Stripe.");
  } catch (error) {
    console.error(
      "Error creating products:",
      error instanceof Error ? error.message : error,
    );
    process.exit(1);
  }
}

createProducts();
