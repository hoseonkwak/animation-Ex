(()=>{const loops=new Map();globalThis.CP={shouldStopExecution(id){const now=performance.now();let state=loops.get(id);if(!state){state={start:now,count:0};loops.set(id,state)}if(++state.count>1000000||now-state.start>250)throw new Error('LOOP_TIME_LIMIT_EXCEEDED');return false},exitedLoop(id){loops.delete(id)}}})();

(function() {
  var button, buttonStyles, materialIcons;

  materialIcons = '<link href="https://fonts.googleapis.com/icon?family=Material+Icons" rel="stylesheet">';

  buttonStyles = '<link href="/runtime/bulk-01m7a760vsq8twv1qmzs8dbdbn/fbaa523dffb004be5f33/__codepen_assets__/085822e6883f99569063f2c1.css" rel="stylesheet">';

  button = '<a href="http://andytran.me" class="at-button"><i class="material-icons">link</i></a>';

  document.body.innerHTML += materialIcons + buttonStyles + button;

}).call(this);

//# sourceMappingURL=data:application/json;base64,eyJ2ZXJzaW9uIjozLCJmaWxlIjoiIiwic291cmNlUm9vdCI6IiIsInNvdXJjZXMiOlsiPGFub255bW91cz4iXSwibmFtZXMiOltdLCJtYXBwaW5ncyI6IkFBQUE7QUFBQSxNQUFBLE1BQUEsRUFBQSxZQUFBLEVBQUE7O0VBQUEsYUFBQSxHQUFnQjs7RUFDaEIsWUFBQSxHQUFlOztFQUVmLE1BQUEsR0FBUzs7RUFFVCxRQUFRLENBQUMsSUFBSSxDQUFDLFNBQWQsSUFBMkIsYUFBQSxHQUFnQixZQUFoQixHQUErQjtBQUwxRCIsInNvdXJjZXNDb250ZW50IjpbIm1hdGVyaWFsSWNvbnMgPSAnPGxpbmsgaHJlZj1cImh0dHBzOi8vZm9udHMuZ29vZ2xlYXBpcy5jb20vaWNvbj9mYW1pbHk9TWF0ZXJpYWwrSWNvbnNcIiByZWw9XCJzdHlsZXNoZWV0XCI+J1xuYnV0dG9uU3R5bGVzID0gJzxsaW5rIGhyZWY9XCJodHRwczovL2NvZGVwZW4uaW8vYW5keXRyYW4vcGVuL3ZMbVJWcC5jc3NcIiByZWw9XCJzdHlsZXNoZWV0XCI+J1xuXG5idXR0b24gPSAnPGEgaHJlZj1cImh0dHA6Ly9hbmR5dHJhbi5tZVwiIGNsYXNzPVwiYXQtYnV0dG9uXCI+PGkgY2xhc3M9XCJtYXRlcmlhbC1pY29uc1wiPmxpbms8L2k+PC9hPidcblxuZG9jdW1lbnQuYm9keS5pbm5lckhUTUwgKz0gbWF0ZXJpYWxJY29ucyArIGJ1dHRvblN0eWxlcyArIGJ1dHRvbiJdfQ==
//# sourceURL=coffeescript
//# sourceURL=pen.js
  