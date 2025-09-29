import { TransactionService } from '@/lib/transactionService';

async function main() {
  console.log('[poll-pending] Starting pending transactions poll...');
  try {
    const results = await TransactionService.pollPendingTransactions();
    console.log(`[poll-pending] Polled ${results.length} pending transactions.`);
  } catch (err) {
    console.error('[poll-pending] Error during polling:', err);
    process.exitCode = 1;
  }
}

main();
