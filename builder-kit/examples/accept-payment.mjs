// Accept a PRISM payment for an order. Show the customer your address and the order id,
// they send PRISM with the order id as the memo, and this waits until it is in a final block.
// Run: node examples/accept-payment.mjs <your PRISM Chain address> <order id> <amount>
import { PrismChain } from '../prism.mjs';
const [to, memo, amount = '1'] = process.argv.slice(2);
if (!to || !memo) { console.log('Usage: node examples/accept-payment.mjs <address> <order id> [amount]'); process.exit(1); }
const chain = new PrismChain();
console.log(`Waiting for ${amount} PRISM to ${to} with memo "${memo}"...`);
const paid = await chain.waitForPayment({ to, memo, amount });
console.log(paid ? `Paid. tx ${paid.hash} in block ${paid.height}` : 'No payment yet.');
