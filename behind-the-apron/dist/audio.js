"use strict";

const sound = (() => {
  let context;
  let master;
  let ambience;
  let ambienceGain;
  let muted=false;
  function unlock() {
    if (!context && window.AudioContext) {
      context=new AudioContext();
      master=context.createGain();
      master.gain.value=muted?0:.42;
      master.connect(context.destination);
      ambience=context.createOscillator();
      ambience.type="sine";
      ambience.frequency.value=51;
      ambienceGain=context.createGain();
      ambienceGain.gain.value=0;
      ambience.connect(ambienceGain).connect(master);
      ambience.start();
    }
    if(context?.state==="suspended") context.resume().catch(()=>{});
  }
  function tone(from,to,duration,volume,type="sine",delay=0) {
    if(!context||muted) return;
    const at=context.currentTime+delay;
    const oscillator=context.createOscillator();
    const gain=context.createGain();
    oscillator.type=type;
    oscillator.frequency.setValueAtTime(from,at);
    oscillator.frequency.exponentialRampToValueAtTime(to,at+duration);
    gain.gain.setValueAtTime(.001,at);
    gain.gain.exponentialRampToValueAtTime(volume,at+.012);
    gain.gain.exponentialRampToValueAtTime(.001,at+duration);
    oscillator.connect(gain).connect(master);
    oscillator.start(at);
    oscillator.stop(at+duration+.02);
  }
  function play(name) {
    if(name==="step") tone(102,48,.09,.08,"triangle");
    if(name==="sneak") tone(98,55,.055,.027,"triangle");
    if(name==="npc") tone(86,38,.16,.14,"triangle");
    if(name==="door") tone(147,58,.40,.11,"sawtooth");
    if(name==="click") tone(300,170,.07,.06,"triangle");
    if(name==="good") {
      tone(425,510,.21,.12,"triangle");
      tone(635,740,.27,.1,"sine",.13);
    }
    if(name==="alert") {
      tone(170,55,.60,.21,"sawtooth");
      tone(208,80,.6,.1,"triangle",.12);
    }
    if(name==="return") {
      tone(520,362,.52,.12,"triangle");
      tone(420,298,.61,.14,"triangle",.38);
    }
  }
  function atmosphere(night,active) {
    if (!context) return;
    ambienceGain.gain.setTargetAtTime(active?(night?.055:.018):0,context.currentTime,.5);
    ambience.frequency.setTargetAtTime(night?44:51,context.currentTime,.5);
  }
  return {
    unlock,play,atmosphere,
    toggle() {
      muted=!muted;
      unlock();
      if(master) master.gain.setTargetAtTime(muted?0:.42,context.currentTime,.04);
      return !muted;
    }
  };
})();
