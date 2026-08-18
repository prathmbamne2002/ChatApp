const cron = require('node-cron');
const Room = require('../models/Room');

const startCronJobs = () => {
  // Run every minute
  cron.schedule('* * * * *', async () => {
    try {
      const now = new Date();
      
      // Find all active rooms whose expiration time has passed
      const result = await Room.updateMany(
        { 
          isActive: true, 
          expiresAt: { $lt: now } 
        },
        { 
          $set: { isActive: false } 
        }
      );

      if (result.modifiedCount > 0) {
        console.log(`[Cron] Soft deleted ${result.modifiedCount} expired room(s).`);
      }
    } catch (error) {
      console.error('[Cron] Error running expiration job:', error);
    }
  });
  
  console.log('Cron jobs started.');
};

module.exports = startCronJobs;
