-- SIMULATED scenario data only. Users are created by scripts/seed-users.ts (no passwords in repo).
insert into public.incidents (id, name) values ('00000000-0000-4000-8000-000000000001', 'SIMULATED: Riverbend Flood Scenario')
on conflict do nothing;
insert into public.shelters (id, incident_id, name, location, capacity, occupancy, verification_status) values
 ('00000000-0000-4000-8000-0000000000a1','00000000-0000-4000-8000-000000000001','Simulated School Hall A','Zone North (simulated)',120,45,'verified'),
 ('00000000-0000-4000-8000-0000000000a2','00000000-0000-4000-8000-000000000001','Simulated Community Center B','Zone East (simulated)',80,0,'unverified')
on conflict do nothing;
-- orgs and areas (migrations 0003+)
insert into public.organizations (id, name, kind) values
 ('00000000-0000-4000-8000-0000000000c1','Simulated Rescue Team Alpha','rescue_team'),
 ('00000000-0000-4000-8000-0000000000c2','Simulated Relief NGO Beta','ngo'),
 ('00000000-0000-4000-8000-0000000000c3','Simulated Flood Authority','government_agency')
on conflict do nothing;
insert into public.affected_areas (id, incident_id, name, geojson, severity) values
 ('00000000-0000-4000-8000-0000000000d1','00000000-0000-4000-8000-000000000001','Zone North (simulated)',
  '{"type":"Polygon","coordinates":[[[0,1],[1,1],[1,2],[0,2],[0,1]]]}','high'),
 ('00000000-0000-4000-8000-0000000000d2','00000000-0000-4000-8000-000000000001','Zone East (simulated)',
  '{"type":"Polygon","coordinates":[[[1,0],[2,0],[2,1],[1,1],[1,0]]]}','moderate')
on conflict do nothing;
insert into public.needs (id, incident_id, type, title, description, area, verification_status, assistance_status) values
 ('00000000-0000-4000-8000-0000000000b1','00000000-0000-4000-8000-000000000001','relief','Drinking water (simulated)','Bottled water for ~200 people','Zone North (simulated)','verified','assistance_planned'),
 ('00000000-0000-4000-8000-0000000000b2','00000000-0000-4000-8000-000000000001','recovery','Repair of damaged footbridge (simulated)','Reported structural damage','Zone East (simulated)','unverified','assessed')
on conflict do nothing;
update public.needs set area_id = '00000000-0000-4000-8000-0000000000d1' where id = '00000000-0000-4000-8000-0000000000b1';
update public.needs set area_id = '00000000-0000-4000-8000-0000000000d2' where id = '00000000-0000-4000-8000-0000000000b2';
