// Copyright (c) 2018, Frappe Technologies Pvt. Ltd. and contributors
// For license information, please see license.txt

frappe.ready(() => {
	var loyalty_points_input = document.getElementById("loyalty-point-to-redeem");
	var loyalty_points_status = document.getElementById("loyalty-points-status");
	var payment_button = document.getElementById("pay-for-order");
	var loyalty_points_to_redeem = 0;

	if (loyalty_points_input) {
		loyalty_points_input.onblur = apply_loyalty_points;
	}

	if (payment_button) {
		payment_button.onclick = pay_for_order;
	}

	function pay_for_order() {
		// make_payment_request accepts only POST and redirects to the payment page
		const args = {
			dn: doc_info.doctype_name,
			dt: doc_info.doctype,
			submit_doc: 1,
			order_type: "Shopping Cart",
			csrf_token: frappe.csrf_token,
		};
		if (loyalty_points_to_redeem) {
			args.loyalty_points = loyalty_points_to_redeem;
		}

		const form = document.createElement("form");
		form.method = "POST";
		form.action =
			"/api/method/erpnext.accounts.doctype.payment_request.payment_request.make_payment_request";
		form.style.display = "none";
		for (const [name, value] of Object.entries(args)) {
			const input = document.createElement("input");
			input.type = "hidden";
			input.name = name;
			input.value = value;
			form.appendChild(input);
		}
		document.body.appendChild(form);
		form.submit();
	}

	function apply_loyalty_points() {
		var loyalty_points = parseInt(loyalty_points_input.value);

		if (!loyalty_points) return;

		const callback = (r) => {
			if (!r) return;

			var message = "";
			let loyalty_amount = flt(r.message * loyalty_points);

			if (doc_info.grand_total && doc_info.grand_total < loyalty_amount) {
				let redeemable_amount = parseInt(doc_info.grand_total / r.message);
				message =
					"You can only redeem max " + redeemable_amount + " points in this order.";
				frappe.msgprint(__(message));
				return;
			}

			message =
				loyalty_points + " Loyalty Points of amount " + loyalty_amount + " is applied.";
			if (loyalty_points_status) {
				loyalty_points_status.innerHTML = message;
			}
			frappe.msgprint(__(message));

			loyalty_points_to_redeem = loyalty_points;
			if (payment_button) {
				payment_button.innerHTML = __("Pay Remaining");
			}
		};

		frappe.call({
			method: "erpnext.accounts.doctype.loyalty_program.loyalty_program.get_redeemption_factor",
			args: {
				customer: doc_info.customer,
			},
			callback,
		});
	}
});
