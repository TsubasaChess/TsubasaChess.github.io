(function (g)
{
    "use strict";

    // Set the language flag class and accessible label for the selected language.
    function setLanguageFlag(lang, element)
    {
        if (!element)
        {
            return;
        }

        element.className = "flag-icon " + (lang === "pl" ? "flag-pl" : "flag-uk");
        element.setAttribute(
            "aria-label",
            lang === "pl" ? "Poland flag" : "United Kingdom flag"
        );
    }

    g.ChessUI =
    {
        setLanguageFlag
    };
})(window);
