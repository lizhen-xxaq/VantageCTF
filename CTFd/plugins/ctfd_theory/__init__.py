from flask import render_template, Blueprint

def load(app):
    bp = Blueprint("ctfd_theory", __name__)

    @bp.route("/theory", methods=["GET"])
    def theory_page():
        return render_template("theory.html")

    app.register_blueprint(bp)
