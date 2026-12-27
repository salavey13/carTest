-- Keep the outbox worker paused until the authenticated Vercel route is
-- deployed. A later activation migration will schedule it after deployment.
select cron.unschedule(jobid)
from cron.job
where jobname='event-ticket-notification-outbox';
