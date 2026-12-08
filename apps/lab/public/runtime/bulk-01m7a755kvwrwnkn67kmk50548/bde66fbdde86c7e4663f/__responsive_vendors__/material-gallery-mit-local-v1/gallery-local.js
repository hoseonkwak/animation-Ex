(() => {
  var __defProp = Object.defineProperty;
  var __defProps = Object.defineProperties;
  var __getOwnPropDescs = Object.getOwnPropertyDescriptors;
  var __getOwnPropNames = Object.getOwnPropertyNames;
  var __getOwnPropSymbols = Object.getOwnPropertySymbols;
  var __hasOwnProp = Object.prototype.hasOwnProperty;
  var __propIsEnum = Object.prototype.propertyIsEnumerable;
  var __defNormalProp = (obj, key, value) => key in obj ? __defProp(obj, key, { enumerable: true, configurable: true, writable: true, value }) : obj[key] = value;
  var __spreadValues = (a, b) => {
    for (var prop in b || (b = {}))
      if (__hasOwnProp.call(b, prop))
        __defNormalProp(a, prop, b[prop]);
    if (__getOwnPropSymbols)
      for (var prop of __getOwnPropSymbols(b)) {
        if (__propIsEnum.call(b, prop))
          __defNormalProp(a, prop, b[prop]);
      }
    return a;
  };
  var __spreadProps = (a, b) => __defProps(a, __getOwnPropDescs(b));
  var __commonJS = (cb, mod) => function __require() {
    try {
      return mod || (0, cb[__getOwnPropNames(cb)[0]])((mod = { exports: {} }).exports, mod), mod.exports;
    } catch (e) {
      throw mod = 0, e;
    }
  };

  // content/reconstruction-dependencies/responsive-material-gallery-event-emitter-v1/emitter.cjs
  var require_emitter = __commonJS({
    "content/reconstruction-dependencies/responsive-material-gallery-event-emitter-v1/emitter.cjs"(exports, module) {
      "use strict";
      var events = /* @__PURE__ */ new WeakMap();
      var counters = {
        registrations: 0,
        duplicateIgnored: 0,
        onceRegistered: 0,
        onceRemoved: 0,
        onceFired: 0,
        offCalls: 0,
        emitCalls: 0,
        callbackCalls: 0
      };
      function table(instance) {
        let map = events.get(instance);
        if (!map) {
          map = /* @__PURE__ */ new Map();
          events.set(instance, map);
        }
        return map;
      }
      function validate(name, listener) {
        if (typeof name !== "string") throw new TypeError("Only actual string event names are supported");
        if (listener !== void 0 && typeof listener !== "function")
          throw new TypeError("Only actual function listeners are supported");
      }
      function remove(instance, name, record) {
        const map = table(instance), list = map.get(name) || [], index = list.indexOf(record);
        if (index < 0) return;
        list.splice(index, 1);
        if (record.once) counters.onceRemoved++;
        if (!list.length) map.delete(name);
      }
      function MotionGalleryEventEmitter() {
      }
      MotionGalleryEventEmitter.prototype.on = function(name, listener) {
        validate(name, listener);
        if (typeof listener !== "function") throw new TypeError("Function listener required");
        const map = table(this), list = map.get(name) || [];
        if (list.some((record) => record.listener === listener)) {
          counters.duplicateIgnored++;
          return this;
        }
        list.push({ listener, once: false });
        map.set(name, list);
        counters.registrations++;
        return this;
      };
      MotionGalleryEventEmitter.prototype.once = function(name, listener) {
        validate(name, listener);
        if (typeof listener !== "function") throw new TypeError("Function listener required");
        const map = table(this), list = map.get(name) || [];
        if (list.some((record) => record.listener === listener)) {
          counters.duplicateIgnored++;
          return this;
        }
        list.push({ listener, once: true });
        map.set(name, list);
        counters.registrations++;
        counters.onceRegistered++;
        return this;
      };
      MotionGalleryEventEmitter.prototype.off = function(name, listener) {
        validate(name, listener);
        counters.offCalls++;
        for (const record of [...table(this).get(name) || []])
          if (listener === void 0 || record.listener === listener) remove(this, name, record);
        return this;
      };
      MotionGalleryEventEmitter.prototype.emitEvent = function(name, args = []) {
        validate(name);
        if (!Array.isArray(args)) throw new TypeError("Actual argument array required");
        counters.emitCalls++;
        for (const record of [...table(this).get(name) || []]) {
          if (!(table(this).get(name) || []).includes(record)) continue;
          if (record.once) {
            remove(this, name, record);
            counters.onceFired++;
          }
          counters.callbackCalls++;
          const result = record.listener.apply(this, args);
          if (!record.once && result === true) remove(this, name, record);
        }
        return this;
      };
      MotionGalleryEventEmitter.prototype.emit = function(name, ...args) {
        return this.emitEvent(name, args);
      };
      MotionGalleryEventEmitter.prototype.addListener = MotionGalleryEventEmitter.prototype.on;
      MotionGalleryEventEmitter.prototype.removeListener = MotionGalleryEventEmitter.prototype.off;
      MotionGalleryEventEmitter.getListenerCount = (instance, name) => (table(instance).get(name) || []).length;
      MotionGalleryEventEmitter.getDiagnostics = () => __spreadProps(__spreadValues({}, counters), {
        pendingOnce: counters.onceRegistered - counters.onceRemoved
      });
      Object.defineProperty(globalThis, "__motionGalleryEmitterDiagnostics", {
        value: MotionGalleryEventEmitter.getDiagnostics
      });
      module.exports = MotionGalleryEventEmitter;
    }
  });

  // content/reconstruction-dependencies/responsive-material-gallery-mit-sources-v1/eventie/eventie.js
  var require_eventie = __commonJS({
    "content/reconstruction-dependencies/responsive-material-gallery-mit-sources-v1/eventie/eventie.js"(exports, module) {
      /*!
       * eventie v1.0.6
       * event binding helper
       *   eventie.bind( elem, 'click', myFn )
       *   eventie.unbind( elem, 'click', myFn )
       * MIT license
       */
      (function(window2) {
        "use strict";
        var docElem = document.documentElement;
        var bind = function() {
        };
        function getIEEvent(obj) {
          var event = window2.event;
          event.target = event.target || event.srcElement || obj;
          return event;
        }
        if (docElem.addEventListener) {
          bind = function(obj, type, fn) {
            obj.addEventListener(type, fn, false);
          };
        } else if (docElem.attachEvent) {
          bind = function(obj, type, fn) {
            obj[type + fn] = fn.handleEvent ? function() {
              var event = getIEEvent(obj);
              fn.handleEvent.call(fn, event);
            } : function() {
              var event = getIEEvent(obj);
              fn.call(obj, event);
            };
            obj.attachEvent("on" + type, obj[type + fn]);
          };
        }
        var unbind = function() {
        };
        if (docElem.removeEventListener) {
          unbind = function(obj, type, fn) {
            obj.removeEventListener(type, fn, false);
          };
        } else if (docElem.detachEvent) {
          unbind = function(obj, type, fn) {
            obj.detachEvent("on" + type, obj[type + fn]);
            try {
              delete obj[type + fn];
            } catch (err) {
              obj[type + fn] = void 0;
            }
          };
        }
        var eventie = {
          bind,
          unbind
        };
        if (typeof define === "function" && define.amd) {
          define(eventie);
        } else if (typeof exports === "object") {
          module.exports = eventie;
        } else {
          window2.eventie = eventie;
        }
      })(window);
    }
  });

  // content/reconstruction-dependencies/responsive-material-gallery-mit-sources-v1/imagesloaded/imagesloaded.js
  var require_imagesloaded = __commonJS({
    "content/reconstruction-dependencies/responsive-material-gallery-mit-sources-v1/imagesloaded/imagesloaded.js"(exports, module) {
      /*!
       * imagesLoaded v3.2.0
       * JavaScript is all like "You images are done yet or what?"
       * MIT License
       */
      (function(window2, factory) {
        "use strict";
        if (typeof define == "function" && define.amd) {
          define([
            "eventEmitter/EventEmitter",
            "eventie/eventie"
          ], function(EventEmitter, eventie) {
            return factory(window2, EventEmitter, eventie);
          });
        } else if (typeof module == "object" && module.exports) {
          module.exports = factory(
            window2,
            require_emitter(),
            require_eventie()
          );
        } else {
          window2.imagesLoaded = factory(
            window2,
            window2.EventEmitter,
            window2.eventie
          );
        }
      })(
        window,
        // --------------------------  factory -------------------------- //
        function factory(window2, EventEmitter, eventie) {
          "use strict";
          var $ = window2.jQuery;
          var console2 = window2.console;
          function extend(a, b) {
            for (var prop in b) {
              a[prop] = b[prop];
            }
            return a;
          }
          var objToString = Object.prototype.toString;
          function isArray(obj) {
            return objToString.call(obj) == "[object Array]";
          }
          function makeArray(obj) {
            var ary = [];
            if (isArray(obj)) {
              ary = obj;
            } else if (typeof obj.length == "number") {
              for (var i = 0; i < obj.length; i++) {
                ary.push(obj[i]);
              }
            } else {
              ary.push(obj);
            }
            return ary;
          }
          function ImagesLoaded(elem, options, onAlways) {
            if (!(this instanceof ImagesLoaded)) {
              return new ImagesLoaded(elem, options, onAlways);
            }
            if (typeof elem == "string") {
              elem = document.querySelectorAll(elem);
            }
            this.elements = makeArray(elem);
            this.options = extend({}, this.options);
            if (typeof options == "function") {
              onAlways = options;
            } else {
              extend(this.options, options);
            }
            if (onAlways) {
              this.on("always", onAlways);
            }
            this.getImages();
            if ($) {
              this.jqDeferred = new $.Deferred();
            }
            var _this = this;
            setTimeout(function() {
              _this.check();
            });
          }
          ImagesLoaded.prototype = new EventEmitter();
          ImagesLoaded.prototype.options = {};
          ImagesLoaded.prototype.getImages = function() {
            this.images = [];
            for (var i = 0; i < this.elements.length; i++) {
              var elem = this.elements[i];
              this.addElementImages(elem);
            }
          };
          ImagesLoaded.prototype.addElementImages = function(elem) {
            if (elem.nodeName == "IMG") {
              this.addImage(elem);
            }
            if (this.options.background === true) {
              this.addElementBackgroundImages(elem);
            }
            var nodeType = elem.nodeType;
            if (!nodeType || !elementNodeTypes[nodeType]) {
              return;
            }
            var childImgs = elem.querySelectorAll("img");
            for (var i = 0; i < childImgs.length; i++) {
              var img = childImgs[i];
              this.addImage(img);
            }
            if (typeof this.options.background == "string") {
              var children = elem.querySelectorAll(this.options.background);
              for (i = 0; i < children.length; i++) {
                var child = children[i];
                this.addElementBackgroundImages(child);
              }
            }
          };
          var elementNodeTypes = {
            1: true,
            9: true,
            11: true
          };
          ImagesLoaded.prototype.addElementBackgroundImages = function(elem) {
            var style = getStyle(elem);
            var reURL = /url\(['"]*([^'"\)]+)['"]*\)/gi;
            var matches = reURL.exec(style.backgroundImage);
            while (matches !== null) {
              var url = matches && matches[1];
              if (url) {
                this.addBackground(url, elem);
              }
              matches = reURL.exec(style.backgroundImage);
            }
          };
          var getStyle = window2.getComputedStyle || function(elem) {
            return elem.currentStyle;
          };
          ImagesLoaded.prototype.addImage = function(img) {
            var loadingImage = new LoadingImage(img);
            this.images.push(loadingImage);
          };
          ImagesLoaded.prototype.addBackground = function(url, elem) {
            var background = new Background(url, elem);
            this.images.push(background);
          };
          ImagesLoaded.prototype.check = function() {
            var _this = this;
            this.progressedCount = 0;
            this.hasAnyBroken = false;
            if (!this.images.length) {
              this.complete();
              return;
            }
            function onProgress(image, elem, message) {
              setTimeout(function() {
                _this.progress(image, elem, message);
              });
            }
            for (var i = 0; i < this.images.length; i++) {
              var loadingImage = this.images[i];
              loadingImage.once("progress", onProgress);
              loadingImage.check();
            }
          };
          ImagesLoaded.prototype.progress = function(image, elem, message) {
            this.progressedCount++;
            this.hasAnyBroken = this.hasAnyBroken || !image.isLoaded;
            this.emit("progress", this, image, elem);
            if (this.jqDeferred && this.jqDeferred.notify) {
              this.jqDeferred.notify(this, image);
            }
            if (this.progressedCount == this.images.length) {
              this.complete();
            }
            if (this.options.debug && console2) {
              console2.log("progress: " + message, image, elem);
            }
          };
          ImagesLoaded.prototype.complete = function() {
            var eventName = this.hasAnyBroken ? "fail" : "done";
            this.isComplete = true;
            this.emit(eventName, this);
            this.emit("always", this);
            if (this.jqDeferred) {
              var jqMethod = this.hasAnyBroken ? "reject" : "resolve";
              this.jqDeferred[jqMethod](this);
            }
          };
          function LoadingImage(img) {
            this.img = img;
          }
          LoadingImage.prototype = new EventEmitter();
          LoadingImage.prototype.check = function() {
            var isComplete = this.getIsImageComplete();
            if (isComplete) {
              this.confirm(this.img.naturalWidth !== 0, "naturalWidth");
              return;
            }
            this.proxyImage = new Image();
            eventie.bind(this.proxyImage, "load", this);
            eventie.bind(this.proxyImage, "error", this);
            eventie.bind(this.img, "load", this);
            eventie.bind(this.img, "error", this);
            this.proxyImage.src = this.img.src;
          };
          LoadingImage.prototype.getIsImageComplete = function() {
            return this.img.complete && this.img.naturalWidth !== void 0;
          };
          LoadingImage.prototype.confirm = function(isLoaded, message) {
            this.isLoaded = isLoaded;
            this.emit("progress", this, this.img, message);
          };
          LoadingImage.prototype.handleEvent = function(event) {
            var method = "on" + event.type;
            if (this[method]) {
              this[method](event);
            }
          };
          LoadingImage.prototype.onload = function() {
            this.confirm(true, "onload");
            this.unbindEvents();
          };
          LoadingImage.prototype.onerror = function() {
            this.confirm(false, "onerror");
            this.unbindEvents();
          };
          LoadingImage.prototype.unbindEvents = function() {
            eventie.unbind(this.proxyImage, "load", this);
            eventie.unbind(this.proxyImage, "error", this);
            eventie.unbind(this.img, "load", this);
            eventie.unbind(this.img, "error", this);
          };
          function Background(url, element) {
            this.url = url;
            this.element = element;
            this.img = new Image();
          }
          Background.prototype = new LoadingImage();
          Background.prototype.check = function() {
            eventie.bind(this.img, "load", this);
            eventie.bind(this.img, "error", this);
            this.img.src = this.url;
            var isComplete = this.getIsImageComplete();
            if (isComplete) {
              this.confirm(this.img.naturalWidth !== 0, "naturalWidth");
              this.unbindEvents();
            }
          };
          Background.prototype.unbindEvents = function() {
            eventie.unbind(this.img, "load", this);
            eventie.unbind(this.img, "error", this);
          };
          Background.prototype.confirm = function(isLoaded, message) {
            this.isLoaded = isLoaded;
            this.emit("progress", this, this.element, message);
          };
          ImagesLoaded.makeJQueryPlugin = function(jQuery) {
            jQuery = jQuery || window2.jQuery;
            if (!jQuery) {
              return;
            }
            $ = jQuery;
            $.fn.imagesLoaded = function(options, callback) {
              var instance = new ImagesLoaded(this, options, callback);
              return instance.jqDeferred.promise($(this));
            };
          };
          ImagesLoaded.makeJQueryPlugin();
          return ImagesLoaded;
        }
      );
    }
  });

  // content/reconstruction-dependencies/responsive-material-gallery-mit-sources-v1/material-photo-gallery/src/js/vendor/google-image-layout.js
  var require_google_image_layout = __commonJS({
    "content/reconstruction-dependencies/responsive-material-gallery-mit-sources-v1/material-photo-gallery/src/js/vendor/google-image-layout.js"(exports, module) {
      (function(root, factory) {
        if (typeof define === "function" && define.amd) {
          define(function() {
            return factory(root);
          });
        } else if (typeof exports === "object") {
          module.exports = factory;
        } else {
          root.GoogleImageLayout = factory(root);
        }
      })(exports, function(root) {
        "use strict";
        var GoogleImageLayout = {};
        var HEIGHTS = [], margin = 5;
        var turnObjToArray = function(obj) {
          return [].map.call(obj, function(element) {
            return element;
          });
        };
        var _debounceOrThrottle = function() {
          if (!useDebounce && !!poll) {
            return;
          }
          clearTimeout(poll);
          poll = setTimeout(function() {
            echo.render();
            poll = null;
          }, delay);
        };
        var _getHeigth = function(images, width, margin2) {
          var r = 0, img;
          for (var i = 0; i < images.length; i++) {
            img = images[i];
            r += parseInt(img.getAttribute("data-width")) / parseInt(img.getAttribute("data-height"));
          }
          return width / r;
        };
        var _setHeight = function(images, height) {
          HEIGHTS.push(height);
          var img;
          for (var i = 0; i < images.length; i++) {
            img = images[i];
            img.style.width = height * parseInt(img.getAttribute("data-width")) / parseInt(img.getAttribute("data-height")) + "px";
            img.style.height = height + "px";
            img.classList.add("layout-completed");
          }
        };
        GoogleImageLayout.init = function(opts) {
          opts = opts || {};
          var nodes = document.querySelectorAll("div[data-google-image-layout]");
          var length = nodes.length;
          var elem;
          for (var i = 0; i < length; i++) {
            elem = nodes[i];
            GoogleImageLayout.align(elem);
          }
          if (opts.after) opts.after();
        };
        GoogleImageLayout.align = function(elem) {
          var containerWidth = elem.clientWidth, maxHeight = parseInt(elem.getAttribute("data-max-height") || 120);
          var imgNodes = turnObjToArray(elem.querySelectorAll("img"));
          w: while (imgNodes.length > 0) {
            for (var i = 1; i <= imgNodes.length; i++) {
              var slice = imgNodes.slice(0, i);
              var h = _getHeigth(slice, containerWidth, margin);
              if (h < maxHeight) {
                _setHeight(slice, h);
                imgNodes = imgNodes.slice(i);
                continue w;
              }
            }
            _setHeight(slice, Math.min(maxHeight, h));
            break;
          }
        };
        return GoogleImageLayout;
      });
    }
  });

  // content/reconstruction-dependencies/responsive-material-gallery-mit-sources-v1/material-photo-gallery/src/js/create-controls.js
  var require_create_controls = __commonJS({
    "content/reconstruction-dependencies/responsive-material-gallery-mit-sources-v1/material-photo-gallery/src/js/create-controls.js"(exports, module) {
      (function(root, factory) {
        if (typeof exports === "object") {
          module.exports = factory();
        } else {
          root.CreateControls = factory();
        }
      })(exports, function() {
        "use strict";
        var CreateControls = {};
        var _cssClasses = {
          CONTROLS: "m-p-g__controls",
          CONTROLS_CLOSE: "m-p-g__controls-close",
          CONTROLS_ARROW: "m-p-g__controls-arrow",
          CONTROLS_NEXT: "m-p-g__controls-arrow--next",
          CONTROLS_PREV: "m-p-g__controls-arrow--prev",
          CONTROLS_BTN: "m-p-g__btn"
        };
        var controlsCloseSvg = '<svg fill="#FFFFFF" height="24" viewBox="0 0 24 24" width="24" xmlns="http://www.w3.org/2000/svg"><path d="M19 6.41L17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z"/><path d="M0 0h24v24H0z" fill="none"/></svg>';
        var controlsPrevSvg = '<svg fill="#FFFFFF" height="24" viewBox="0 0 24 24" width="24" xmlns="http://www.w3.org/2000/svg"><path d="M0 0h24v24H0z" fill="none"/><path d="M20 11H7.83l5.59-5.59L12 4l-8 8 8 8 1.41-1.41L7.83 13H20v-2z"/></svg>';
        var controlsNextSvg = '<svg fill="#FFFFFF" height="24" viewBox="0 0 24 24" width="24" xmlns="http://www.w3.org/2000/svg"><path d="M0 0h24v24H0z" fill="none"/><path d="M12 4l-1.41 1.41L16.17 11H4v2h12.17l-5.58 5.59L12 20l8-8z"/></svg>';
        function _createEl(el, className, attr) {
          var element = document.createElement(el);
          if (className && typeof className === "object") {
            className.forEach(function(c) {
              element.classList.add(c);
            });
          } else {
            element.classList.add(className);
          }
          return element;
        }
        function init() {
          var controls = _createEl("div", _cssClasses.CONTROLS);
          var close = _createEl("button", _cssClasses.CONTROLS_CLOSE);
          var next = _createEl("button", [_cssClasses.CONTROLS_ARROW, _cssClasses.CONTROLS_NEXT]);
          var prev = _createEl("button", [_cssClasses.CONTROLS_ARROW, _cssClasses.CONTROLS_PREV]);
          var childrenControls = [close, next, prev];
          for (var i = 0; i < childrenControls.length; i++) {
            controls.appendChild(childrenControls[i]);
          }
          var closeBtn = _createEl("span", _cssClasses.CONTROLS_BTN);
          var nextBtn = _createEl("span", _cssClasses.CONTROLS_BTN);
          var prevBtn = _createEl("span", _cssClasses.CONTROLS_BTN);
          closeBtn.innerHTML = controlsCloseSvg;
          nextBtn.innerHTML = controlsNextSvg;
          prevBtn.innerHTML = controlsPrevSvg;
          close.appendChild(closeBtn);
          next.appendChild(nextBtn);
          prev.appendChild(prevBtn);
          return controls;
        }
        CreateControls.init = init;
        return CreateControls;
      });
    }
  });

  // content/reconstruction-dependencies/responsive-material-gallery-mit-sources-v1/material-photo-gallery/src/js/material-photo-gallery.js
  var require_material_photo_gallery = __commonJS({
    "content/reconstruction-dependencies/responsive-material-gallery-mit-sources-v1/material-photo-gallery/src/js/material-photo-gallery.js"(exports, module) {
      (function(root, factory) {
        if (typeof define === "function" && define.amd) {
          define(factory);
        } else if (typeof exports === "object") {
          module.exports = factory(
            require_imagesloaded(),
            require_google_image_layout(),
            require_create_controls()
          );
        } else {
          root.Gallery = factory(
            window.imagesLoaded,
            window.GoogleImageLayout
          );
        }
      })(exports, function(imagesLoaded, GoogleImageLayout, CreateControls) {
        "use strict";
        var Gallery = function(element) {
          this._element = element;
          this._layout();
        };
        var transform = false, transformString = "transform", domPrefixes = "Webkit Moz ms".split(" "), pfx = "", elem = document.createElement("div");
        if (elem.style.transform !== void 0) {
          transform = true;
        }
        if (transform === false) {
          for (var i = 0; i < domPrefixes.length; i++) {
            if (elem.style[domPrefixes[i] + "Transform"] !== void 0) {
              pfx = domPrefixes[i];
              transformString = pfx + "Transform";
              transform = true;
              break;
            }
          }
        }
        var transitions = {
          "transition": "transitionend",
          "WebkitTransition": "webkitTransitionEnd",
          "MozTransition": "transitionend",
          "OTransition": "otransitionend"
        }, transitionendString, elem = document.createElement("div");
        for (var t in transitions) {
          if (typeof elem.style[t] !== "undefined") {
            transitionendString = transitions[t];
            break;
          }
        }
        function debounce(func, wait, immediate) {
          var timeout;
          return function() {
            var context = this, args = arguments;
            var later = function() {
              timeout = null;
              if (!immediate) func.apply(context, args);
            };
            var callNow = immediate && !timeout;
            clearTimeout(timeout);
            timeout = setTimeout(later, wait);
            if (callNow) func.apply(context, args);
          };
        }
        Gallery.prototype._cssClasses = {
          GALLERY: "m-p-g",
          THUMBS_BOX: "m-p-g__thumbs",
          THUMB_IMG: "m-p-g__thumbs-img",
          FULL_BOX: "m-p-g__fullscreen",
          FULL_IMG: "m-p-g__fullscreen-img",
          CONTROLS: "m-p-g__controls",
          CONTROLS_CLOSE: "m-p-g__controls-close",
          CONTROLS_NEXT: "m-p-g__controls-arrow--next",
          CONTROLS_PREV: "m-p-g__controls-arrow--prev"
        };
        Gallery.prototype._layout = function() {
          var gallery = this;
          gallery._thumbs = [];
          var imgLoad = imagesLoaded(document.querySelector("div[data-google-image-layout]"));
          imgLoad.on("progress", function(instance, image) {
            image.img.setAttribute("data-width", image.img.offsetWidth);
            image.img.setAttribute("data-height", image.img.offsetHeight);
            gallery._thumbs.push(image.img);
          });
          imgLoad.on("done", function(instance) {
            var g = new GoogleImageLayout().init({
              after: function() {
                gallery.init();
                gallery._loadFullImgs();
              }
            });
          });
          imgLoad.on("fail", function(instance) {
            var galleryEl = gallery._element;
            var alertBox = document.createElement("div");
            alertBox.className = "m-p-g__alertBox";
            var alertBoxTitle = document.createElement("h2");
            alertBoxTitle.innerHTML = "Error";
            var alertBoxMessage = document.createElement("p");
            alertBox.appendChild(alertBoxTitle);
            alertBox.appendChild(alertBoxMessage);
            galleryEl.appendChild(alertBox);
            var brokenImages = [];
            instance.images.forEach(function(image) {
              if (!image.isLoaded) {
                brokenImages.push(image.img.currentSrc);
              }
            });
            alertBoxMessage.innerHTML = "Failed to load: " + brokenImages;
          });
          window.onresize = debounce(function() {
            var g = new GoogleImageLayout().init({
              after: function() {
                setTimeout(function() {
                  gallery._handleResize();
                }, 500);
              }
            });
          }, 25);
        };
        Gallery.prototype.init = function() {
          var controls = CreateControls.init();
          this._element.appendChild(controls);
          this._gallery = this._element;
          this._thumbsBox = this._gallery.querySelector("." + this._cssClasses.THUMBS_BOX);
          this._fullBox = this._gallery.querySelector("." + this._cssClasses.FULL_BOX);
          this._controls = this._gallery.querySelector("." + this._cssClasses.CONTROLS);
          this._closeBtn = this._controls.querySelector("." + this._cssClasses.CONTROLS_CLOSE);
          this._prevBtn = this._controls.querySelector("." + this._cssClasses.CONTROLS_PREV);
          this._nextBtn = this._controls.querySelector("." + this._cssClasses.CONTROLS_NEXT);
          this._fullImgsLoaded = false;
          this._fullImgOpen = false;
          this._bindEvents.call(this);
        };
        Gallery.prototype._bindEvents = function() {
          for (var i2 = 0, ii = this._thumbs.length; i2 < ii; i2++) {
            this._thumbs[i2].addEventListener("click", this._handleThumbClick.bind(this));
            this._thumbs[i2].addEventListener("mouseover", this._handleThumbHover.bind(this));
          }
          this._closeBtn.addEventListener("click", this._handleClose.bind(this));
          this._nextBtn.addEventListener("click", this._handleNext.bind(this));
          this._prevBtn.addEventListener("click", this._handlePrev.bind(this));
          window.addEventListener("scroll", this._handleScroll.bind(this));
        };
        Gallery.prototype._handleScroll = debounce(function() {
          if (this._fullImgsLoaded) this._resetFullImg.call(this);
        }, 25);
        Gallery.prototype._handleResize = function() {
          if (this._fullImgsLoaded) this._resetFullImg.call(this);
        };
        Gallery.prototype._loadFullImgs = function() {
          var src, img;
          for (var i2 = 0, ii = this._thumbs.length; i2 < ii; i2++) {
            src = this._thumbs[i2].getAttribute("data-full");
            img = new Image();
            img.src = src;
            img.classList.add(this._cssClasses.FULL_IMG);
            this._fullBox.appendChild(img);
          }
          this._loadFullImgsDone.call(this);
        };
        Gallery.prototype._loadFullImgsDone = function() {
          var imgLoad = imagesLoaded(this._fullBox);
          imgLoad.on("always", function(instance) {
            var imgArr = instance.images;
            imgArr.forEach(function(img) {
              if (!img.isLoaded) console.error(img.img.src + " failed to load.");
            });
            this._fullImgs = [];
            this._fullImgDimensions = [];
            this._fullImgsTransforms = [];
            for (var i2 = 0, ii = imgArr.length; i2 < ii; i2++) {
              var rect = imgArr[i2].img.getBoundingClientRect();
              this._fullImgs.push(imgArr[i2].img);
              this._positionFullImgs.call(this, imgArr[i2].img, i2);
              this._fullImgDimensions.push(rect);
            }
            this._fullImgsLoaded = true;
          }.bind(this));
        };
        Gallery.prototype._positionFullImgs = function(img, i2, applyTransform) {
          var transform2 = this._transformFullImg(img, this._thumbs[i2]);
          this._fullImgsTransforms.push(transform2);
          img.style.marginTop = -img.height / 2 + "px";
          img.style.marginLeft = -img.width / 2 + "px";
          if (applyTransform !== false) {
            img.style[transformString] = transform2;
          }
        };
        Gallery.prototype._transformFullImg = function(fullImg, thumb, fullImgSize) {
          var scaleX, scaleY, transX, transY;
          fullImg = fullImg.getBoundingClientRect();
          thumb = thumb.getBoundingClientRect();
          if (fullImgSize) {
            scaleX = (thumb.width / fullImgSize.width).toFixed(3);
            scaleY = (thumb.height / fullImgSize.height).toFixed(3);
            transX = thumb.left - fullImgSize.left + fullImgSize.width / 2;
            transY = thumb.top - fullImgSize.top + fullImgSize.height / 2;
          } else {
            scaleX = (thumb.width / fullImg.width).toFixed(3);
            scaleY = (thumb.height / fullImg.height).toFixed(3);
            transX = thumb.left - fullImg.left + fullImg.width / 2;
            transY = thumb.top - fullImg.top + fullImg.height / 2;
          }
          var transform2 = "translate(" + transX + "px," + transY + "px) scale(" + scaleX + "," + scaleY + ")";
          return transform2;
        };
        Gallery.prototype._resetFullImg = function() {
          this._fullImgsTransforms = [];
          for (var i2 = 0, ii = this._fullImgs.length; i2 < ii; i2++) {
            var size = {
              width: this._fullImgDimensions[i2].width,
              height: this._fullImgDimensions[i2].height,
              left: this._fullImgDimensions[i2].left,
              top: this._fullImgDimensions[i2].top
            };
            if (i2 === this._thumbIndex && this._fullImgOpen) {
              this._fullImgs[i2].removeAttribute("style");
              this._positionFullImgs.call(this, this._fullImgs[i2], i2, false);
            } else {
              this._fullImgs[i2].removeAttribute("style");
              this._positionFullImgs.call(this, this._fullImgs[i2], i2);
            }
          }
        };
        Gallery.prototype._handleThumbHover = function(event) {
          if (this._fullImgsLoaded && !this._fullImgOpen) {
            this._transformThumbSetup.call(this, event);
          }
        };
        Gallery.prototype._handleThumbClick = function(event) {
          if (this._thumb != event.target) {
            this._thumb = event.target;
            this._thumbIndex = this._thumbs.indexOf(this._thumb);
            this._fullImg = this._fullImgs[this._thumbIndex];
          }
          if (this._setupComplete && this._fullImgsLoaded && !this._fullImgOpen) {
            this._activateFullImg.call(this);
            this._activateControls.call(this);
            this._activateFullBox.call(this);
            this._disableScroll();
          }
        };
        Gallery.prototype._transformThumbSetup = function(event, fn) {
          this._setupComplete = false;
          this._thumb = event.target;
          this._thumbIndex = this._thumbs.indexOf(this._thumb);
          this._fullImg = this._fullImgs[this._thumbIndex];
          this._setupComplete = true;
          if (fn) fn();
        };
        Gallery.prototype._activateFullImg = function() {
          this._thumb.classList.add("hide");
          this._fullImg.classList.add("active");
          this._fullImg.style[transformString] = "translate3d(0,0,0)";
          this._fullImgOpen = true;
          this._fullImgs.forEach(function(img) {
            if (!img.classList.contains("active")) {
              img.classList.add("almost-active");
            }
          });
        };
        Gallery.prototype._activateFullBox = function() {
          this._fullBox.classList.add("active");
        };
        Gallery.prototype._activateControls = function() {
          this._controls.classList.add("active");
        };
        Gallery.prototype._handleClose = function() {
          if (this._fullImgOpen) {
            this._closeFullImg.call(this);
          }
        };
        Gallery.prototype._closeFullImg = function() {
          var animation = function() {
            this._fullBox.classList.remove("active");
            this._controls.classList.remove("active");
            this._fullImg.style[transformString] = this._fullImgsTransforms[this._thumbIndex];
            this._thumb.classList.remove("hide");
            this._fullImgs.forEach(function(img) {
              img.classList.remove("almost-active");
            });
            var fullImgTransEnd = function() {
              this._fullImg.classList.remove("active");
              this._fullImg.removeEventListener(transitionendString, fullImgTransEnd);
              this._fullImgOpen = false;
            }.bind(this);
            this._fullImg.addEventListener(transitionendString, fullImgTransEnd);
            this._enableScroll();
          }.bind(this);
          window.requestAnimationFrame(animation);
        };
        Gallery.prototype._handleNext = function() {
          if (this._fullImgOpen) {
            this._changeImg.call(this, "next");
          }
        };
        Gallery.prototype._handlePrev = function() {
          if (this._fullImgOpen) {
            this._changeImg.call(this, "prev");
          }
        };
        Gallery.prototype._changeImg = function(dir) {
          this._thumbIndex = this._fullImgs.indexOf(this._fullImg);
          dir === "next" ? this._thumbIndex += 1 : this._thumbIndex -= 1;
          this._newFullImg = dir === "next" ? this._fullImg.nextElementSibling : this._fullImg.previousElementSibling;
          if (!this._newFullImg || this._newFullImg.nodeName !== "IMG") {
            this._newFullImg = dir === "next" ? this._newFullImg = this._fullImgs[0] : this._newFullImg = this._fullImgs[this._fullImgs.length - 1];
            dir === "next" ? this._thumbIndex = 0 : this._thumbIndex = this._fullImgs.length - 1;
          }
          this._newFullImg.style[transformString] = "translate3d(0,0,0)";
          this._fullImg.classList.remove("active");
          this._fullImg.style[transformString] = this._fullImgsTransforms[this._thumbIndex - 1];
          this._fullImg = this._newFullImg;
          this._fullImg.classList.add("active");
        };
        Gallery.prototype._disableScroll = function() {
          function preventDefault(e) {
            e = e || window.event;
            if (e.preventDefault) e.preventDefault();
            e.returnValue = false;
          }
          window.onwheel = preventDefault;
          window.ontouchmove = preventDefault;
        };
        Gallery.prototype._enableScroll = function() {
          window.onwheel = null;
          window.ontouchmove = null;
        };
        return Gallery;
      });
    }
  });

  // content/reconstruction-dependencies/responsive-material-gallery-mit-sources-v1/material-photo-gallery/src/js/index.js
  var MaterialPhotoGallery = require_material_photo_gallery();
  window.MaterialPhotoGallery = MaterialPhotoGallery;
})();
