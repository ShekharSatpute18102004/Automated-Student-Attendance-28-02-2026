var passport = require('passport');
var User = require('../models/user');
const MailSender = require('../mail');
var LocalStrategy = require('passport-local').Strategy;

// -----------------------------------------------
// SERIALIZE / DESERIALIZE
// -----------------------------------------------
passport.serializeUser(function (user, done) {
    done(null, user.id);
});

passport.deserializeUser(function (id, done) {
    User.findById(id, function (err, user) {
        done(err, user);
    });
});

// -----------------------------------------------
// EMAIL VALIDATION
// -----------------------------------------------
function validateEmail(email) {
    var re = /^(([^<>()[\]\\.,;:\s@\"]+(\.[^<>()[\]\\.,;:\s@\"]+)*)|(\".+\"))@((\[[0-9]{1,3}\.[0-9]{1,3}\.[0-9]{1,3}\.[0-9]{1,3}\])|(([a-zA-Z\-0-9]+\.)+[a-zA-Z]{2,}))$/;

    if (re.test(email)) {
        return email.endsWith("@seamedu.in");
    }
    return false;
}

// -----------------------------------------------
// PASSWORD VALIDATION
// -----------------------------------------------
function validatePassword(password) {
    const errors = [];

    if (password.length < 6)
        errors.push("Your password must be at least 6 characters.");
    if (password.length > 15)
        errors.push("Your password must be at most 15 characters.");
    if (!/[A-Z]/.test(password))
        errors.push("Your password must contain at least one uppercase letter.");
    if (!/[a-z]/.test(password))
        errors.push("Your password must contain at least one lowercase letter.");
    if (!/[0-9]/.test(password))
        errors.push("Your password must contain at least one digit.");
    if (!/[!@#$%^&*]/.test(password))
        errors.push("Your password must contain at least one special character.");

    return errors;
}



// ===============================================
//  CLEAN & FIXED local-register STRATEGY
// ===============================================

passport.use(
    "local-register",
    new LocalStrategy(
        {
            usernameField: "email",
            passwordField: "password",
            passReqToCallback: true,
        },
        async function (req, email, password, done) {
            try {
                let { name, class: classs, rollnumber, year } = req.body;

                // -----------------------------
                // VALIDATIONS
                // -----------------------------
                req.checkBody("email", "Invalid email").notEmpty().isEmail();
                req.checkBody("password", "Invalid password").notEmpty();

                const errors = req.validationErrors();
                let messages = [];

                if (errors) {
                    errors.forEach((err) => messages.push(err.msg));
                    return done(null, false, req.flash("error", messages));
                }

                if (!validateEmail(email)) {
                    return done(
                        null,
                        false,
                        req.flash("error", "Email must be @seamedu.in")
                    );
                }

                let passErrors = validatePassword(password);
                if (passErrors.length > 0) {
                    return done(null, false, req.flash("error", passErrors));
                }

                // -----------------------------------
                // ROLE FIX (CRITICAL)
                // -----------------------------------
                let role = req.body.who; // comes from route
                if (!role) role = "1";   // default = student ("1")

                // -----------------------------------
                // STUDENT VALIDATION
                // -----------------------------------
                if (role === "1") {
                    if (year === "Year")
                        return done(null, false, req.flash("error", "Please select a year"));

                    if (classs === "Class")
                        return done(null, false, req.flash("error", "Please select a class"));
                }

                // -----------------------------------
                // CHECK DUPLICATES
                // -----------------------------------
                const emailExists = await User.findOne({ email: email });
                if (emailExists)
                    return done(null, false, req.flash("error", "Email already in use."));

                if (rollnumber) {
                    const rollExists = await User.findOne({ rollnumber: rollnumber });
                    if (rollExists)
                        return done(null, false, req.flash("error", "Roll number already in use."));
                }

                // -----------------------------------
                // CREATE USER
                // -----------------------------------
                const newUser = new User();

                newUser.name = name;
                newUser.email = email;
                newUser.password = newUser.encryptPassword(password);
                newUser.class = classs;
                newUser.rollnumber = rollnumber;
                newUser.who = role;     // FIXED ✔

                if (role === "1") newUser.year = year;

                await newUser.save();
                return done(null, newUser);
            } catch (err) {
                return done(err);
            }
        }
    )
);

// ===============================================
// LOGIN STRATEGY
// ===============================================

passport.use(
    "local-login",
    new LocalStrategy(
        {
            usernameField: "email",
            passwordField: "password",
            passReqToCallback: true,
        },
        function (req, email, password, done) {
            req.checkBody("email", "Invalid Email").notEmpty().isEmail();
            req.checkBody("password", "Invalid password").notEmpty();

            const errors = req.validationErrors();
            if (errors) {
                let messages = [];
                errors.forEach((err) => messages.push(err.msg));
                return done(null, false, req.flash("error", messages));
            }

            User.findOne({ email: email }, function (err, user) {
                if (err) return done(err);
                if (!user)
                    return done(null, false, { message: "User not found." });
                if (!user.validPassword(password))
                    return done(null, false, { message: "Invalid Password" });

                return done(null, user);
            });
        }
    )
);

module.exports = passport;
