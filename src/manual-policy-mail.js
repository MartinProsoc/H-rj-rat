// Separate manual privacy notices; never changes the policy version or automated notice.
export const MANUAL_POLICY_SCHEMA = [
  `CREATE TABLE IF NOT EXISTS manual_policy_mail (
    id TEXT PRIMARY KEY, revision INTEGER NOT NULL, subject TEXT NOT NULL, title TEXT NOT NULL,
    message TEXT NOT NULL, created_at INTEGER NOT NULL, approved_at INTEGER, completed_at INTEGER)`,
  `CREATE UNIQUE INDEX IF NOT EXISTS manual_policy_one_open ON manual_policy_mail ((1)) WHERE completed_at IS NULL`,
  `CREATE TABLE IF NOT EXISTS manual_policy_sent (
    campaign TEXT NOT NULL, user_id TEXT NOT NULL, PRIMARY KEY (campaign,user_id))`,
];
function cleanManualMail(body){
  if(!body||typeof body!=='object')return null;
  const subject=typeof body.subject==='string'?body.subject.trim():'';
  const title=typeof body.title==='string'?body.title.trim():'';
  const message=typeof body.message==='string'?body.message.trim():'';
  if(!subject||subject.length>150||/[\r\n\u0000]/.test(subject)||!title||title.length>150||!message||message.length>8000)return null;
  return {subject,title,message};
}
export { cleanManualMail };
export async function activeManualMail(db) {
  return db.prepare('SELECT * FROM manual_policy_mail WHERE completed_at IS NULL LIMIT 1').first();
}
export async function manualCounts(db, campaign) {
  const cutoff=campaign.approved_at;
  const recipients=await db.prepare('SELECT COUNT(*) AS n FROM users WHERE email IS NOT NULL AND (? IS NULL OR created_at <= ?)').bind(cutoff,cutoff).first();
  const sent=await db.prepare('SELECT COUNT(*) AS n FROM manual_policy_sent s JOIN users u ON u.id=s.user_id WHERE s.campaign=? AND u.email IS NOT NULL AND u.created_at <= ?').bind(campaign.id,cutoff).first();
  return {recipients:Number(recipients.n),sent:Number(sent.n)};
}
export async function manualMailApi(req, env, {json,err,readJson,render,sendTest}) {
  const db=env.DB;
  let campaign=await activeManualMail(db);
  if(req.method==='POST'){
    const body=await readJson(req);
    if(!body)return err(400,'Hibás kérés.');
    if(body.action==='create'){
      if(campaign)return err(409,'Már van nyitott körlevél.');
      const id=crypto.randomUUID();
      const result=await db.prepare('INSERT OR IGNORE INTO manual_policy_mail(id,revision,subject,title,message,created_at) VALUES (?,1,?,?,?,?)')
        .bind(id,'Tájékoztatás az adatkezelésről','Adatkezelési tájékoztatás','',Date.now()).run();
      if(!result.meta.changes)return err(409,'Már van nyitott körlevél.');
    }else{
      if(!campaign||body.id!==campaign.id||body.revision!==campaign.revision)return err(409,'Közben változott a piszkozat. Töltsd újra az oldalt.');
      if(campaign.approved_at)return err(409,'A kiküldésre jóváhagyott levél már nem módosítható.');
      let result;
      if(body.action==='save'){
        const mail=cleanManualMail(body.mail);
        if(!mail)return err(400,'Adj meg érvényes tárgyat, címet és szöveget (legfeljebb 8000 karakter).');
        result=await db.prepare('UPDATE manual_policy_mail SET subject=?,title=?,message=?,revision=revision+1 WHERE id=? AND revision=? AND approved_at IS NULL AND completed_at IS NULL')
          .bind(mail.subject,mail.title,mail.message,campaign.id,campaign.revision).run();
      }else if(body.action==='approve'){
        if(!cleanManualMail(campaign)||body.confirm!==true)return err(400,'Előbb mentsd el és erősítsd meg a levelet.');
        result=await db.prepare('UPDATE manual_policy_mail SET approved_at=?,revision=revision+1 WHERE id=? AND revision=? AND approved_at IS NULL AND completed_at IS NULL')
          .bind(Date.now(),campaign.id,campaign.revision).run();
      }else if(body.action==='discard'){
        result=await db.prepare('DELETE FROM manual_policy_mail WHERE id=? AND revision=? AND approved_at IS NULL AND completed_at IS NULL')
          .bind(campaign.id,campaign.revision).run();
      }else if(body.action==='test'){
        if(!cleanManualMail(campaign))return err(400,'Előbb mentsd el a teljes levelet.');
        const problem=await sendTest(render(campaign));
        if(problem)return err(400,problem);
        return json({tested:true});
      }else return err(400,'Ismeretlen művelet.');
      if(!result.meta.changes)return err(409,'Közben változott a piszkozat. Töltsd újra az oldalt.');
    }
    campaign=await activeManualMail(db);
  }
  const last=await db.prepare('SELECT id,subject,completed_at FROM manual_policy_mail WHERE completed_at IS NOT NULL ORDER BY completed_at DESC LIMIT 1').first();
  if(!campaign)return json({campaign:null,last});
  const counts=await manualCounts(db,campaign);
  return json({campaign:{...campaign,...counts,preview:render(campaign).html},last});
}
