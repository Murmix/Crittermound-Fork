
// Dark mode: the colours are in Content/dark.css. Set here, before the page is drawn, so it doesn't flash white.
function SetDarkMode(on) {
    $('html').toggleClass('dark', on);
    $('#darkModeButton').text(on ? 'light mode' : 'dark mode');
}

function ToggleDarkMode() {
    var on = !$('html').hasClass('dark');
    localStorage.setItem('darkMode', on ? 'on' : 'off');
    SetDarkMode(on);
}

SetDarkMode(localStorage.getItem('darkMode') === 'on');

$(document).ready(function () {

    setInterval(function () {
        Tipped.create('.tipped', { position: 'bottom', behavior: 'hide', radius: false, showDelay: 25, fadeIn: 0, fadeOut: 0, hideOthers: true });
        $(".tipped").bind('destroyed', function () {
            Tipped.remove($(this));
        });
        $(".tipped").removeClass("tipped");
    }, 500);

    (function ($) {
        $.event.special.destroyed = {
            remove: function (o) {
                if (o.handler) {
                    o.handler.apply(this, arguments);
                }
            }
        }
    })(jQuery)

    gameFormatNumber = function (number) {
        if (number == undefined) return 'undefined';
        if (typeof (number) === 'function') {
            return number().toString().replace(/\B(?=(\d{3})+(?!\d))/g, ',');
        }
        return number.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ',');
    }

    ko.bindingHandlers['class'] = {
        'update': function (element, valueAccessor) {
            if (element['__ko__previousClassValue__']) {
                $(element).removeClass(element['__ko__previousClassValue__']);
            }
            var value = ko.utils.unwrapObservable(valueAccessor());
            $(element).addClass(value);
            element['__ko__previousClassValue__'] = value;
        }
    };

    $("table.critter > tbody").unbind("click").on("click", "tr.critterRow", function (e) {
        if (e.shiftKey) {
            game.Lock(ko.dataFor(this));
        } else {
            game.Select(ko.dataFor(this));
        }
    });

    $("table.map > tbody").unbind("click").on("click", "tr > td.fog.unlocked", function (e) {
        game.MapSelect(ko.dataFor(this));
    });

    // Send selected critters (or all of them, with shift) from both hatcheries to a job.
    // With nothing selected, send the highest-scoring unlocked critter from either hatchery.
    // Skips a hatchery with nothing to send, because Move would pick its top critter instead.
    function MoveFromHatcheries(job, e) {
        var all = game.femaleMound().concat(game.maleMound());
        if (!e.shiftKey && !all.some(function (c) { return c.isSelected(); })) {
            var best = null;
            $.each(all, function (i, c) { if (!c.isLocked() && (best == null || c.score > best.score)) best = c; });
            if (best == null) return;
            best.isSelected(true);
        }
        $.each({ Female: game.femaleMound, Male: game.maleMound }, function (name, mound) {
            var critters = mound().filter(function (c) { return e.shiftKey || c.isSelected(); });
            if (critters.length > 0) game.Move(job, name, game, e);
        });
    }

    // Hunt the next enemy now, as when the hunting timer on the Soldiers tab fills up
    function HuntNow() {
        if (!game.atWar() || game.inBattle()) return;
        game.autoBattleClock(game.autoBattleTime);
        if (game.map().SetRandomBattle()) game.StartBattle();
    }

    // Hotkeys. H = hunt, from any tab. In the Royal Hatchery: B = boost, Q = new queen,
    // K = new king, W = workers, S = soldiers, shift + W or S = all workers or soldiers.
    // This file is loaded twice, so remove any earlier handler before adding it.
    $(document).off('.hotkeys').on('keydown.hotkeys', function (e) {
        if (e.ctrlKey || e.altKey || e.metaKey || e.originalEvent.repeat) return;
        if ($(e.target).is('input, textarea, select')) return;
        if (e.which === 72 && !e.shiftKey) HuntNow();
        if (!$('#tabs-hatchery').is(':visible')) return;

        if (e.which === 87) MoveFromHatcheries('Worker', e);
        if (e.which === 83 && !game.inBattle()) MoveFromHatcheries('Army', e);
        if (e.shiftKey) return;

        if (e.which === 66) game.Boost();
        if (e.which === 81) game.Move('Mate', 'Female', game, e);
        if (e.which === 75) game.Move('Mate', 'Male', game, e);
    });

    // Let go of the sort menus after a choice, so the hotkeys work straight away
    $(document).on('change.hotkeys', '#tabs-hatchery select', function () {
        this.blur();
    });

    var shifted = false;
    $(document).on('keyup keydown', function (e) {
        if ((e.shiftKey || e.ctrlKey) && !shifted) {
            $("button.female.one").hide();
            $("button.male.one").hide();
            if (game.isHeirsUnlocked()) $("button.female.two").show();
            if (game.isHeirsUnlocked()) $("button.male.two").show();
            $("button.mine").text("all workers");
            $("button.army").text("all soldiers");
            $("button.recycle").text("sacrifice all");
            shifted = true;
        }

        if (!e.shiftKey && !e.ctrlKey && shifted) {
            $("button.female.one").show();
            $("button.male.one").show();
            $("button.female.two").hide();
            $("button.male.two").hide();
            $("button.mine").text("workers");
            $("button.army").text("soldiers");
            $("button.recycle").text("sacrifice");
            shifted = false;
        }
    });


});

function Reset() {
    var result = confirm("Are you sure you want to start over?");
    if (result == true) {
        localStorage.clear();
        location.reload();
    }
}

function Export() {
    $("#txtExport").val(game.Save());
    $("#txtExport").select();
    $("#export").modal({ close: true });
}

function ShowImport() {
    $("#txtImport").val("");
    $("#import").modal({ close: true });
}

function Import() {
    game.Load($("#txtImport").val());
    $("#txtImport").val("");
}