import { VaultService } from '../../../../../src/core/vault';
import { NoteService } from '../../../../../src/core/note-service';
import { SafeFs } from '../../../../../src/core/safe-fs';
async function main(): Promise<void> {
  const vault = new VaultService('C:/Users/87110/AppData/Local/Temp/kb-rig-et23-iter1/vault');
  const files = await vault.listNoteFiles();
  console.log('listNoteFiles:', files.length, JSON.stringify(files.slice(0, 2)));
  const safeFs = new (SafeFs as never)();
  const svc = new NoteService(vault, safeFs as never);
  try {
    const notes = await svc.listAll();
    console.log('listAll:', notes.length, notes[0] ? (notes[0].meta.title + ' | ' + notes[0].meta.id) : 'EMPTY');
  } catch (e) { console.log('listAll ERR', String(e).slice(0, 300)); }
}
void main();
