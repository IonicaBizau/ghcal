// Dependencies
var Cheerio = require("cheerio")
  , Request = require("request")
  , Typpy = require("typpy")
  ;

/**
 * GhCal
 * Fetches the GitHub contributions calendar data (in JSON format).
 *
 * @name GhCal
 * @function
 * @param {String|Object} username The username or an object containing:
 *
 *  - `username` (String): The GitHub username.
 *  - `cookie` (String): An optional cookie. Could be useful to get the private calendar stats.
 *
 * @return {Request} The request stream.
 */
var GhCal = module.exports = function (options, callback) {

    if (Typpy(options, String)) {
        options = {
            username: options
        };
    }

    if (!options.username || !Typpy(options.username, String)) {
        return callback(new Error("Invalid username."));
    }

    var url = "http://github.com/users/" + options.username + "/contributions"
      , headers = {}
      ;

    if (options.cookie) {
        headers["Cookie"] = options.cookie;
    }

    return Request({
        url: url
      , headers: headers
    }, function (err, res, body) {
        if (err) { return callback(err); }
        if (res.statusCode === 404) {
            return callback(new Error("User doesn't exist."));
        }
        if (res.statusCode !== 200) {
            return callback(new Error("Cannot fetch data for this user."));
        }

        var $ = Cheerio.load(body)
          , counts = {}
          , resData = []
          ;

        // The contribution counts are stored in the tooltips
        $("tool-tip[for]").each(function () {
            var text = $(this).text().trim()
              , match = text.match(/^([\d,]+) contribution/)
              ;
            counts[$(this).attr("for")] = match ? parseInt(match[1].replace(/,/g, ""), 10) : 0;
        });

        $("[data-date]").each(function () {
            var $day = $(this)
              , cDate = $day.attr("data-date")
              , cCount = $day.attr("data-count")
              ;

            cCount = cCount !== undefined ? parseInt(cCount, 10) : counts[$day.attr("id")];
            if (!cDate || typeof cCount !== "number" || isNaN(cCount)) { return; }
            resData.push([cDate, cCount]);
        });

        // Sort the days chronologically (the calendar is rendered row by row)
        resData.sort(function (a, b) {
            return a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0;
        });

        callback(null, resData);
    });
};
