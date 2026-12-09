/**
 * Ready-to-use narration samples for the workbench. Kept server-side so the
 * standalone client and the DSH client generate byte-identical SRT files.
 */
export const EXAMPLES = [
  {
    id: 'wolf',
    label: { zh: '狼来了（寓言）', en: 'The Boy Who Cried Wolf' },
    maxChars: 30,
    mode: 'sentence',
    text: '从前有个放羊的小孩，每天赶着羊群到山坡上吃草。山里太安静，他想开个玩笑，便大喊：狼来了！狼来了！山下的农夫们放下手里的活，拿着锄头跑上山来，却发现连狼的影子都没有。小孩哈哈大笑，农夫们摇摇头走了。过了几天，他又喊了一次，农夫们再次赶来，还是一场恶作剧。这一次，他们严肃地告诉他：不要再撒谎了。不久之后，真的来了一只大灰狼，悄悄靠近羊群。小孩吓得拼命呼救，可山下再也没有人相信他。狼叼走了好几只羊，小孩坐在山坡上哭了。他终于明白：说谎的人，即使说了真话，也没有人相信。',
  },
];

export function exampleById(id) {
  return EXAMPLES.find((item) => item.id === id) || EXAMPLES[0];
}
